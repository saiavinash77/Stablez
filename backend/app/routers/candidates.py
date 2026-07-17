"""
Candidate router — onboarding, profile, dashboard.
"""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.models.interview_system import (
    CandidateProfile, User, AuditLog, InterviewSession, JobCampaign, RecruiterProfile
)
from app.schemas.interview_system import (
    CandidateOnboarding, CandidateProfileOut, CandidateProfileUpdate, CandidateListOut
)

router = APIRouter()


# ---------- Helpers ----------

def _profile_out(profile: CandidateProfile) -> CandidateProfileOut:
    """Convert ORM model to Pydantic output."""
    return CandidateProfileOut(
        id=profile.id,
        user_id=profile.user_id,
        education=profile.education or [],
        past_roles=profile.past_roles or [],
        projects=profile.projects or [],
        skills=profile.skills or {"strong": [], "mid": [], "weak": []},
        resume_url=profile.resume_url,
        layoff_proof_url=profile.layoff_proof_url,
        layoff_verified=profile.layoff_verified,
        interview_ready=profile.interview_ready,
        overall_score=float(profile.overall_score) if profile.overall_score is not None else None,
        agent_type=profile.agent_type.value if profile.agent_type else None,
        layoff_reason=profile.layoff_reason,
        desired_role=profile.desired_role,
        mobile_number=profile.mobile_number,
        linkedin_url=profile.linkedin_url,
        github_url=profile.github_url,
        portfolio_url=profile.portfolio_url,
        profession=profile.profession,
        last_company=profile.last_company,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        name=profile.user.name if profile.user else "",
        email=profile.user.email if profile.user else "",
    )



# ---------- Onboarding ----------

@router.post("/onboarding", response_model=CandidateProfileOut)
def create_onboarding(
    payload: CandidateOnboarding,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Check if profile already exists
    existing = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Profile already exists. Use PUT to update.")
    
    profile = CandidateProfile(
        user_id=current_user.id,
        education=[e.model_dump() for e in payload.education],
        past_roles=[r.model_dump() for r in payload.past_roles],
        projects=[p.model_dump() for p in payload.projects],
        skills=payload.skills.model_dump(),
        resume_url=payload.resume_url,
        layoff_proof_url=payload.layoff_proof_url,
        interview_ready=True,  # After onboarding, they are ready
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    
    # Log
    db.add(AuditLog(
        actor_id=current_user.id,
        action="candidate_onboarding",
        resource_type="candidate_profile",
        resource_id=profile.id,
    ))
    db.commit()
    
    return _profile_out(profile)


@router.get("/me", response_model=CandidateProfileOut)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found. Complete onboarding first.")
    return _profile_out(profile)


@router.put("/me", response_model=CandidateProfileOut)
def update_profile(
    payload: CandidateProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    if payload.education is not None:
        profile.education = [e.model_dump() for e in payload.education]
    if payload.past_roles is not None:
        profile.past_roles = [r.model_dump() for r in payload.past_roles]
    if payload.projects is not None:
        profile.projects = [p.model_dump() for p in payload.projects]
    if payload.skills is not None:
        profile.skills = payload.skills.model_dump()
    if payload.resume_url is not None:
        profile.resume_url = payload.resume_url
    if payload.interview_ready is not None:
        profile.interview_ready = payload.interview_ready
    if payload.layoff_reason is not None:
        profile.layoff_reason = payload.layoff_reason
    if payload.desired_role is not None:
        profile.desired_role = payload.desired_role
    if payload.linkedin_url is not None:
        profile.linkedin_url = payload.linkedin_url
    if payload.github_url is not None:
        profile.github_url = payload.github_url
    if payload.portfolio_url is not None:
        profile.portfolio_url = payload.portfolio_url
    if payload.mobile_number is not None:
        profile.mobile_number = payload.mobile_number
    if payload.profession is not None:
        profile.profession = payload.profession
    if payload.last_company is not None:
        profile.last_company = payload.last_company
    
    db.commit()
    db.refresh(profile)
    return _profile_out(profile)


# ---------- Dashboard ----------

@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    interviews = db.query(InterviewSession).filter(
        InterviewSession.candidate_id == current_user.id
    ).order_by(InterviewSession.created_at.desc()).all()
    
    interviews_out = []
    for i in interviews:
        item = {
            "id": str(i.id),
            "type": i.type.value,
            "status": i.status.value,
            "overall_score": i.scores.get("overall") if i.scores else None,
            "created_at": i.created_at.isoformat(),
            "campaign": None
        }
        if i.campaign_id:
            campaign = db.query(JobCampaign).filter(JobCampaign.id == i.campaign_id).first()
            if campaign:
                recruiter_profile = db.query(RecruiterProfile).filter(
                    RecruiterProfile.user_id == campaign.recruiter_id
                ).first()
                item["campaign"] = {
                    "id": str(campaign.id),
                    "title": campaign.title,
                    "company_name": recruiter_profile.company_name if recruiter_profile else "Hiring Partner",
                    "agent_domain": campaign.agent_domain,
                    "agent_persona": campaign.agent_persona,
                    "focus_skills": campaign.focus_skills
                }
        interviews_out.append(item)

    # Calculate latest score safely
    latest_score = None
    for i in interviews:
        if i.scores and "overall" in i.scores:
            try:
                latest_score = float(i.scores["overall"])
                break
            except (TypeError, ValueError):
                pass
    
    return {
        "profile": _profile_out(profile) if profile else None,
        "interview_count": len([i for i in interviews if i.status.value == "completed"]),
        "latest_score": latest_score,
        "interviews": interviews_out,
    }
