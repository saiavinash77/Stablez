"""
Recruiter Router — search, shortlist, dashboard, analytics.
"""

import uuid
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import String, func

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.models.interview_system import (
    User, CandidateProfile, RecruiterProfile, InterviewSession,
    Shortlist, ShortlistStatus, AuditLog, JobPosting
)
from app.schemas.interview_system import (
    CandidateProfileOut, CandidateListOut, ShortlistCreateRequest,
    ShortlistUpdateRequest, ShortlistOut, ShortlistListOut,
    JobPostingCreate, JobPostingOut, JobPostingListOut
)

router = APIRouter()


# ---------- Helpers ----------

def _candidate_out(profile: CandidateProfile) -> CandidateProfileOut:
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
        overall_score=float(profile.overall_score) if profile.overall_score else None,
        agent_type=profile.agent_type.value if profile.agent_type else None,
        layoff_reason=profile.layoff_reason,
        desired_role=profile.desired_role,
        linkedin_url=profile.linkedin_url,
        github_url=profile.github_url,
        portfolio_url=profile.portfolio_url,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        name=profile.user.name if profile.user else "",
        email=profile.user.email if profile.user else "",
    )



# ---------- Recruiter Onboarding ----------

@router.post("/onboarding")
def create_recruiter_profile(
    company_name: str,
    company_website: Optional[str] = None,
    job_title: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    existing = db.query(RecruiterProfile).filter(RecruiterProfile.user_id == current_user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Profile already exists")
    
    profile = RecruiterProfile(
        user_id=current_user.id,
        company_name=company_name,
        company_website=company_website,
        job_title=job_title,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/me")
def get_recruiter_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    profile = db.query(RecruiterProfile).filter(RecruiterProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


# ---------- Candidate Search ----------

@router.get("/candidates", response_model=CandidateListOut)
def search_candidates(
    skills: Optional[str] = None,  # comma-separated
    min_score: Optional[float] = None,
    role: Optional[str] = None,
    limit: int = Query(default=20, le=100),
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    q = db.query(CandidateProfile).join(User, CandidateProfile.user_id == User.id)
    
    # Only verified candidates
    q = q.filter(CandidateProfile.layoff_verified == True)
    q = q.filter(CandidateProfile.interview_ready == True)
    
    if skills:
        skill_list = [s.strip().lower() for s in skills.split(",")]
        # Simple search: check if skill is in strong/mid/weak arrays
        # In production, use PostgreSQL JSONB operators or full-text search
        for skill in skill_list:
            q = q.filter(
                (CandidateProfile.skills.cast(String).ilike(f"%{skill}%"))
            )
    
    if min_score is not None:
        q = q.filter(CandidateProfile.overall_score >= min_score)
    
    if role:
        q = q.filter(
            (CandidateProfile.past_roles.cast(String).ilike(f"%{role}%")) |
            (User.name.ilike(f"%{role}%"))
        )
    
    total = q.count()
    profiles = q.order_by(CandidateProfile.overall_score.desc()).offset(offset).limit(limit).all()
    
    return CandidateListOut(
        items=[_candidate_out(p) for p in profiles],
        total=total,
    )


@router.get("/candidates/{candidate_id}", response_model=CandidateProfileOut)
def get_candidate_detail(
    candidate_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == candidate_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Log view
    db.add(AuditLog(
        actor_id=current_user.id,
        action="view_candidate",
        resource_type="candidate",
        resource_id=profile.id,
    ))
    db.commit()
    
    return _candidate_out(profile)


# ---------- Shortlist ----------

@router.post("/shortlist")
def add_to_shortlist(
    payload: ShortlistCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    # Check if already shortlisted
    existing = db.query(Shortlist).filter(
        Shortlist.recruiter_id == current_user.id,
        Shortlist.candidate_id == payload.candidate_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already shortlisted")
    
    shortlist = Shortlist(
        recruiter_id=current_user.id,
        candidate_id=payload.candidate_id,
        status=ShortlistStatus.shortlisted,
        notes=payload.notes,
    )
    db.add(shortlist)
    db.commit()
    db.refresh(shortlist)
    return shortlist


@router.get("/shortlist", response_model=ShortlistListOut)
def get_shortlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    items = db.query(Shortlist).filter(
        Shortlist.recruiter_id == current_user.id
    ).order_by(Shortlist.created_at.desc()).all()
    
    result = []
    for s in items:
        candidate = db.query(CandidateProfile).filter(CandidateProfile.user_id == s.candidate_id).first()
        out = ShortlistOut(
            id=s.id,
            recruiter_id=s.recruiter_id,
            candidate_id=s.candidate_id,
            status=s.status.value,
            notes=s.notes,
            created_at=s.created_at,
            updated_at=s.updated_at,
            candidate_name=candidate.user.name if candidate and candidate.user else "",
            candidate_score=float(candidate.overall_score) if candidate and candidate.overall_score else None,
            candidate_skills=candidate.skills if candidate else {},
        )
        result.append(out)
    
    return ShortlistListOut(items=result, total=len(result))


@router.put("/shortlist/{shortlist_id}")
def update_shortlist(
    shortlist_id: uuid.UUID,
    payload: ShortlistUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    shortlist = db.query(Shortlist).filter(
        Shortlist.id == shortlist_id,
        Shortlist.recruiter_id == current_user.id
    ).first()
    if not shortlist:
        raise HTTPException(status_code=404, detail="Shortlist entry not found")
    
    if payload.status:
        shortlist.status = ShortlistStatus(payload.status.value)
    if payload.notes is not None:
        shortlist.notes = payload.notes
    
    db.commit()
    db.refresh(shortlist)
    return shortlist


# ---------- Job Postings ----------

@router.post("/jobs", response_model=JobPostingOut)
def create_job(
    payload: JobPostingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    job = JobPosting(
        recruiter_id=current_user.id,
        title=payload.title,
        description=payload.description,
        required_skills=payload.required_skills,
        experience_level=payload.experience_level,
        location=payload.location,
        salary_range=payload.salary_range,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@router.get("/jobs", response_model=JobPostingListOut)
def list_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    jobs = db.query(JobPosting).filter(
        JobPosting.recruiter_id == current_user.id
    ).order_by(JobPosting.created_at.desc()).all()
    
    return JobPostingListOut(
        items=[JobPostingOut.model_validate(j) for j in jobs],
        total=len(jobs),
    )


# ---------- Analytics ----------

@router.get("/analytics")
def get_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    total_candidates_viewed = db.query(AuditLog).filter(
        AuditLog.actor_id == current_user.id,
        AuditLog.action == "view_candidate"
    ).count()
    
    total_shortlists = db.query(Shortlist).filter(
        Shortlist.recruiter_id == current_user.id
    ).count()
    
    interviews_sent = db.query(Shortlist).filter(
        Shortlist.recruiter_id == current_user.id,
        Shortlist.status == ShortlistStatus.interview_sent
    ).count()
    
    return {
        "candidates_viewed": total_candidates_viewed,
        "shortlists_created": total_shortlists,
        "interviews_sent": interviews_sent,
        "response_rate": (interviews_sent / total_shortlists * 100) if total_shortlists > 0 else 0,
    }
