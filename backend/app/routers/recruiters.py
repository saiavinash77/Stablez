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
    Shortlist, ShortlistStatus, AuditLog, JobPosting, JobCampaign,
    InterviewType, InterviewStatus
)
from app.schemas.interview_system import (
    CandidateProfileOut, CandidateListOut, ShortlistCreateRequest,
    ShortlistUpdateRequest, ShortlistOut, ShortlistListOut,
    JobPostingCreate, JobPostingOut, JobPostingListOut,
    JobCampaignCreate, JobCampaignOut, JobCampaignListOut
)
from app.services.ai_interview import ai_service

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
        overall_score=float(profile.overall_score) if profile.overall_score is not None else None,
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
    max_score: Optional[float] = None,
    role: Optional[str] = None,
    experience_level: Optional[str] = None,  # junior, mid, senior, staff
    layoff_recency: Optional[str] = None,  # 1m, 3m, 6m
    desired_role: Optional[str] = None,
    sort_by: str = Query(default="score", regex="^(score|name|created)$"),
    sort_order: str = Query(default="desc", regex="^(asc|desc)$"),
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
        for skill in skill_list:
            q = q.filter(
                (CandidateProfile.skills.cast(String).ilike(f"%{skill}%"))
            )
    
    if min_score is not None:
        q = q.filter(CandidateProfile.overall_score >= min_score)
    
    if max_score is not None:
        q = q.filter(CandidateProfile.overall_score <= max_score)
    
    if role:
        q = q.filter(
            (CandidateProfile.past_roles.cast(String).ilike(f"%{role}%")) |
            (User.name.ilike(f"%{role}%"))
        )
    
    if desired_role:
        q = q.filter(CandidateProfile.desired_role.ilike(f"%{desired_role}%"))
    
    if experience_level:
        # Map experience level to score ranges
        level_map = {
            "junior": (0, 10),
            "mid": (10, 15),
            "senior": (15, 18),
            "staff": (18, 20),
        }
        if experience_level in level_map:
            lo, hi = level_map[experience_level]
            q = q.filter(CandidateProfile.overall_score >= lo, CandidateProfile.overall_score <= hi)
    
    if layoff_recency:
        from datetime import datetime, timedelta
        days_map = {"1m": 30, "3m": 90, "6m": 180}
        if layoff_recency in days_map:
            cutoff = datetime.utcnow() - timedelta(days=days_map[layoff_recency])
            q = q.filter(CandidateProfile.updated_at >= cutoff)
    
    total = q.count()
    
    # Sorting
    sort_col = CandidateProfile.overall_score
    if sort_by == "name":
        sort_col = User.name
    elif sort_by == "created":
        sort_col = CandidateProfile.created_at
    
    if sort_order == "asc":
        sort_col = sort_col.asc()
    else:
        sort_col = sort_col.desc()
    
    profiles = q.order_by(sort_col).offset(offset).limit(limit).all()
    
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
    
    # Count completed interviews from sessions where this recruiter is involved
    completed_interviews = db.query(InterviewSession).filter(
        InterviewSession.recruiter_id == current_user.id,
        InterviewSession.status == InterviewStatus.completed
    ).count()
    
    # Response rate = completed interviews / interviews sent
    response_rate = (completed_interviews / interviews_sent * 100) if interviews_sent > 0 else 0
    
    return {
        "candidates_viewed": total_candidates_viewed,
        "shortlists_created": total_shortlists,
        "interviews_sent": interviews_sent,
        "completed_interviews": completed_interviews,
        "response_rate": round(response_rate, 1),
    }


# ---------- Job Campaigns ----------

@router.post("/campaigns", response_model=JobCampaignOut)
def create_campaign(
    payload: JobCampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    campaign = JobCampaign(
        recruiter_id=current_user.id,
        title=payload.title,
        agent_domain=payload.agent_domain,
        agent_persona=payload.agent_persona,
        custom_instructions=payload.custom_instructions,
        focus_skills=payload.focus_skills,
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return campaign


@router.get("/campaigns", response_model=JobCampaignListOut)
def list_campaigns(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    campaigns = db.query(JobCampaign).filter(
        JobCampaign.recruiter_id == current_user.id
    ).order_by(JobCampaign.created_at.desc()).all()
    
    return JobCampaignListOut(
        items=campaigns,
        total=len(campaigns),
    )


@router.get("/campaigns/{campaign_id}")
def get_campaign_detail(
    campaign_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    campaign = db.query(JobCampaign).filter(
        JobCampaign.id == campaign_id,
        JobCampaign.recruiter_id == current_user.id
    ).first()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    # Fetch all interview sessions linked to this campaign
    sessions = db.query(InterviewSession).filter(
        InterviewSession.campaign_id == campaign_id
    ).order_by(InterviewSession.created_at.desc()).all()
    
    leaderboard = []
    for s in sessions:
        candidate = db.query(CandidateProfile).filter(CandidateProfile.user_id == s.candidate_id).first()
        leaderboard.append({
            "id": str(s.id),
            "candidate_id": str(s.candidate_id),
            "candidate_name": candidate.user.name if candidate and candidate.user else "Unknown",
            "candidate_email": candidate.user.email if candidate and candidate.user else "",
            "status": s.status.value,
            "overall_score": float(s.scores.get("overall", 0)) if s.scores else None,
            "created_at": s.created_at.isoformat(),
        })
        
    return {
        "campaign": {
            "id": str(campaign.id),
            "title": campaign.title,
            "agent_domain": campaign.agent_domain,
            "agent_persona": campaign.agent_persona,
            "custom_instructions": campaign.custom_instructions,
            "focus_skills": campaign.focus_skills,
            "created_at": campaign.created_at.isoformat(),
        },
        "leaderboard": leaderboard,
    }


@router.post("/campaigns/{campaign_id}/invite")
def bulk_invite_to_campaign(
    campaign_id: uuid.UUID,
    candidate_ids: List[uuid.UUID],
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    campaign = db.query(JobCampaign).filter(
        JobCampaign.id == campaign_id,
        JobCampaign.recruiter_id == current_user.id
    ).first()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    invited_sessions = []
    for cid in candidate_ids:
        # Verify candidate exists
        candidate = db.query(CandidateProfile).filter(CandidateProfile.user_id == cid).first()
        if not candidate:
            continue
            
        # Check if already has a pending or completed interview for this campaign
        existing = db.query(InterviewSession).filter(
            InterviewSession.candidate_id == cid,
            InterviewSession.campaign_id == campaign_id
        ).first()
        
        if existing:
            continue
            
        # Create a new interview session linked to this campaign
        session = InterviewSession(
            candidate_id=cid,
            recruiter_id=current_user.id,
            campaign_id=campaign_id,
            type=InterviewType.coding,  # default to coding
            status=InterviewStatus.pending,
        )
        db.add(session)
        
        # Also auto-add to shortlist if not already there
        shortlisted = db.query(Shortlist).filter(
            Shortlist.recruiter_id == current_user.id,
            Shortlist.candidate_id == cid
        ).first()
        
        if not shortlisted:
            shortlist_entry = Shortlist(
                recruiter_id=current_user.id,
                candidate_id=cid,
                status=ShortlistStatus.interview_sent,
                notes=f"Auto-shortlisted via campaign: {campaign.title}",
            )
            db.add(shortlist_entry)
        else:
            shortlisted.status = ShortlistStatus.interview_sent
            
        invited_sessions.append(session)
        
    db.commit()
    return {"status": "success", "invited_count": len(invited_sessions)}


@router.post("/recommendations")
async def get_ai_recommendations(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    """Get AI-powered candidate recommendations based on a natural language query!
    
    Request body: { "query": "I need a DevOps Engineer with 4+ years of exp..." }
    """
    original_query = payload.get("query")
    if not original_query:
        raise HTTPException(status_code=400, detail="Query is required")

    # Step 1: Parse the recruiter's query with AI
    requirements = await ai_service.parse_recruiter_query(original_query)

    # Step 2: Build SQL query with filters
    candidates_query = db.query(CandidateProfile).join(User, CandidateProfile.user_id == User.id)
    candidates_query = candidates_query.filter(CandidateProfile.layoff_verified == True)
    candidates_query = candidates_query.filter(CandidateProfile.interview_ready == True)

    # Filter by minimum years of experience if provided
    min_years = requirements.get("min_years_experience")
    if min_years and isinstance(min_years, (int, float)):
        from sqlalchemy import func
        experience_in_years = func.extract('year', func.age(func.current_date(), CandidateProfile.career_start_date))
        candidates_query = candidates_query.filter(experience_in_years >= min_years)

    # Filter by context keywords using PostgreSQL FTS if provided
    context_keywords = requirements.get("context_keywords")
    if context_keywords:
        from sqlalchemy import func
        # Convert keywords to tsquery format (OR: |)
        keyword_list = [k.strip() for k in context_keywords.split(",") if k.strip()]
        if keyword_list:
            fts_query_str = " | ".join(keyword_list)
            # Create tsvector from skills JSON and project_experience_text
            skills_text = func.coalesce(func.cast(CandidateProfile.skills, db.String), "")
            project_text = func.coalesce(CandidateProfile.project_experience_text, "")
            combined_text = func.concat(skills_text, " ", project_text)
            ts_vector = func.to_tsvector('english', combined_text)
            ts_query = func.to_tsquery('english', fts_query_str)
            candidates_query = candidates_query.filter(ts_vector.op('@@')(ts_query))

    # Limit to top 40 candidates to keep AI scoring fast
    candidates = candidates_query.limit(40).all()

    if not candidates:
        return {
            "requirements": requirements,
            "candidates": []
        }

    # Step 3: Convert candidates to dicts
    candidate_dicts = [_candidate_out(c).model_dump() for c in candidates]

    # Step 4: Batch score all candidates with a single AI call
    batch_scores = await ai_service.batch_score_candidates(original_query, candidate_dicts)

    # Step 5: Create a map of candidate_id → score
    score_map = {str(s["candidate_id"]): s for s in batch_scores}

    # Step 6: Combine candidates with scores and sort
    scored_candidates = []
    for candidate_dict in candidate_dicts:
        candidate_id = str(candidate_dict.get("user_id", candidate_dict.get("id")))
        score_data = score_map.get(candidate_id, {"match_score": 0, "explanation": "No score available"})
        scored_candidates.append({
            "candidate": candidate_dict,
            "match_score": score_data.get("match_score", 0),
            "explanation": score_data.get("explanation", "")
        })

    # Sort by match score descending
    scored_candidates.sort(key=lambda x: x["match_score"], reverse=True)
    # Return top 10
    scored_candidates = scored_candidates[:10]

    return {
        "requirements": requirements,
        "candidates": scored_candidates
    }
