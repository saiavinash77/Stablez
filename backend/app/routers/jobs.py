"""
Job Postings Router — public + recruiter endpoints.
"""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.models.interview_system import JobPosting, User
from app.schemas.interview_system import (
    JobPostingCreate, JobPostingOut, JobPostingListOut
)

router = APIRouter()


# ---------- Public ----------

@router.get("", response_model=JobPostingListOut)
def list_open_jobs(
    search: Optional[str] = None,
    location: Optional[str] = None,
    limit: int = Query(default=20, le=100),
    offset: int = 0,
    db: Session = Depends(get_db),
):
    """List all open job postings (visible to candidates)."""
    q = db.query(JobPosting).filter(JobPosting.status == "open")
    
    if search:
        q = q.filter(
            (JobPosting.title.ilike(f"%{search}%")) |
            (JobPosting.description.ilike(f"%{search}%"))
        )
    if location:
        q = q.filter(JobPosting.location.ilike(f"%{location}%"))
    
    total = q.count()
    jobs = q.order_by(JobPosting.created_at.desc()).offset(offset).limit(limit).all()
    
    return JobPostingListOut(
        items=[JobPostingOut.model_validate(j) for j in jobs],
        total=total,
    )


@router.get("/{job_id}", response_model=JobPostingOut)
def get_job_detail(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    job = db.query(JobPosting).filter(JobPosting.id == job_id).first()
    if not job or job.status != "open":
        raise HTTPException(status_code=404, detail="Job not found")
    return JobPostingOut.model_validate(job)


# ---------- Recruiter-only ----------

@router.post("", response_model=JobPostingOut)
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
    return JobPostingOut.model_validate(job)


@router.put("/{job_id}", response_model=JobPostingOut)
def update_job(
    job_id: uuid.UUID,
    payload: JobPostingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    job = db.query(JobPosting).filter(
        JobPosting.id == job_id,
        JobPosting.recruiter_id == current_user.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job.title = payload.title
    job.description = payload.description
    job.required_skills = payload.required_skills
    job.experience_level = payload.experience_level
    job.location = payload.location
    job.salary_range = payload.salary_range
    
    db.commit()
    db.refresh(job)
    return JobPostingOut.model_validate(job)


@router.delete("/{job_id}")
def delete_job(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    job = db.query(JobPosting).filter(
        JobPosting.id == job_id,
        JobPosting.recruiter_id == current_user.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job.status = "closed"
    db.commit()
    return {"status": "closed"}
