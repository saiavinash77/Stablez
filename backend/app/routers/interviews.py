"""
Interview Router — The core of the platform.

Handles:
- Starting an interview
- Getting the current question
- Submitting answers
- Generating scorecards
- Recruiter-initiated interviews
"""

import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.models.interview_system import (
    User, CandidateProfile, InterviewSession, InterviewQuestion,
    InterviewType, InterviewStatus, AuditLog, Shortlist
)
from app.schemas.interview_system import (
    InterviewStartRequest, InterviewSessionOut, InterviewQuestionOut,
    AnswerSubmitRequest, ScorecardOut, InterviewListOut
)
from app.services.ai_interview import ai_service

router = APIRouter()


# ---------- Helpers ----------

def _session_out(session: InterviewSession, db: Session) -> InterviewSessionOut:
    """Convert ORM to Pydantic."""
    questions = db.query(InterviewQuestion).filter(
        InterviewQuestion.session_id == session.id
    ).order_by(InterviewQuestion.order).all()
    
    candidate = db.query(User).filter(User.id == session.candidate_id).first()
    
    return InterviewSessionOut(
        id=session.id,
        candidate_id=session.candidate_id,
        recruiter_id=session.recruiter_id,
        type=session.type.value,
        status=session.status.value,
        transcript=session.transcript or [],
        scores=session.scores or {},
        strengths=session.strengths or [],
        weaknesses=session.weaknesses or [],
        created_at=session.created_at,
        completed_at=session.completed_at,
        questions=[InterviewQuestionOut.model_validate(q) for q in questions],
        candidate_name=candidate.name if candidate else "",
    )


# ---------- Candidate Interview Flow ----------

@router.post("/start", response_model=InterviewSessionOut)
async def start_interview(
    payload: InterviewStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify candidate profile exists
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Complete onboarding before starting an interview")
    if not profile.interview_ready:
        raise HTTPException(status_code=400, detail="Profile not marked as interview-ready")
    
    # Check if there's an existing in-progress session
    existing = db.query(InterviewSession).filter(
        InterviewSession.candidate_id == current_user.id,
        InterviewSession.status == InterviewStatus.in_progress
    ).first()
    if existing:
        return _session_out(existing, db)
    
    # Create new session
    session = InterviewSession(
        candidate_id=current_user.id,
        type=payload.type,
        status=InterviewStatus.in_progress,
        transcript=[],
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    
    # Generate first question
    question_data = await ai_service.generate_question(
        candidate_profile=profile.__dict__,
        question_number=1,
        previous_questions=[],
        interview_type=payload.type.value,
    )
    
    question = InterviewQuestion(
        session_id=session.id,
        question_text=question_data["question_text"],
        expected_topics=question_data.get("expected_topics", []),
        order=1,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    
    # Update transcript
    session.transcript = [{
        "role": "ai",
        "message": question_data["question_text"],
        "timestamp": question.created_at.isoformat(),
    }]
    db.commit()
    
    return _session_out(session, db)


@router.get("/{session_id}", response_model=InterviewSessionOut)
def get_interview(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview not found")
    
    # Authorization: candidate can see their own, recruiter can see theirs
    if session.candidate_id != current_user.id and session.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return _session_out(session, db)


@router.post("/{session_id}/answer", response_model=InterviewSessionOut)
async def submit_answer(
    session_id: uuid.UUID,
    payload: AnswerSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview not found")
    if session.candidate_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your interview")
    if session.status != InterviewStatus.in_progress:
        raise HTTPException(status_code=400, detail="Interview is not in progress")
    
    # Find the current question
    question = db.query(InterviewQuestion).filter(InterviewQuestion.id == payload.question_id).first()
    if not question or question.session_id != session_id:
        raise HTTPException(status_code=404, detail="Question not found")
    if question.answer_text is not None:
        raise HTTPException(status_code=400, detail="Question already answered")
    
    # Save answer
    question.answer_text = payload.answer_text
    db.commit()
    
    # Evaluate answer
    eval_result = await ai_service.evaluate_answer(
        question_text=question.question_text,
        expected_topics=question.expected_topics or [],
        answer_text=payload.answer_text,
    )
    
    question.ai_score = eval_result
    question.evaluated_at = datetime.utcnow()
    db.commit()
    
    # Update transcript
    transcript = session.transcript or []
    transcript.append({
        "role": "candidate",
        "message": payload.answer_text,
        "timestamp": datetime.utcnow().isoformat(),
    })
    session.transcript = transcript
    db.commit()
    
    # Get current question count
    question_count = db.query(InterviewQuestion).filter(
        InterviewQuestion.session_id == session_id
    ).count()
    
    if question_count >= 5:
        # Complete interview and generate summary
        session.status = InterviewStatus.completed
        session.completed_at = datetime.utcnow()
        
        # Get profile for summary
        profile = db.query(CandidateProfile).filter(
            CandidateProfile.user_id == current_user.id
        ).first()
        
        # Build transcript for summary
        all_questions = db.query(InterviewQuestion).filter(
            InterviewQuestion.session_id == session_id
        ).order_by(InterviewQuestion.order).all()
        
        summary_transcript = []
        for q in all_questions:
            summary_transcript.append({
                "question": q.question_text,
                "answer": q.answer_text or "",
                "scores": q.ai_score or {},
            })
        
        summary = await ai_service.generate_summary(
            candidate_profile=profile.__dict__ if profile else {},
            transcript=summary_transcript,
        )
        
        session.scores = summary.get("scores", {})
        session.scores["overall"] = summary.get("overall_score", 0)
        session.strengths = summary.get("strengths", [])
        session.weaknesses = summary.get("weaknesses", [])
        db.commit()
        
        # Update candidate profile overall score
        if profile:
            profile.overall_score = summary.get("overall_score", 0)
            db.commit()
    else:
        # Generate next question
        previous_questions = [q.question_text for q in db.query(InterviewQuestion).filter(
            InterviewQuestion.session_id == session_id
        ).order_by(InterviewQuestion.order).all()]
        
        profile = db.query(CandidateProfile).filter(
            CandidateProfile.user_id == current_user.id
        ).first()
        
        next_q_data = await ai_service.generate_question(
            candidate_profile=profile.__dict__ if profile else {},
            question_number=question_count + 1,
            previous_questions=previous_questions,
            interview_type=session.type.value,
        )
        
        next_question = InterviewQuestion(
            session_id=session.id,
            question_text=next_q_data["question_text"],
            expected_topics=next_q_data.get("expected_topics", []),
            order=question_count + 1,
        )
        db.add(next_question)
        db.commit()
        db.refresh(next_question)
        
        # Update transcript with new question
        transcript.append({
            "role": "ai",
            "message": next_q_data["question_text"],
            "timestamp": next_question.created_at.isoformat(),
        })
        session.transcript = transcript
        db.commit()
    
    return _session_out(session, db)


@router.get("/{session_id}/scorecard", response_model=ScorecardOut)
def get_scorecard(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview not found")
    if session.candidate_id != current_user.id and session.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    if session.status != InterviewStatus.completed:
        raise HTTPException(status_code=400, detail="Interview not yet completed")
    
    return ScorecardOut(
        session_id=session.id,
        overall_score=session.scores.get("overall", 0) if session.scores else 0,
        max_score=20.0,
        scores=session.scores or {},
        strengths=session.strengths or [],
        weaknesses=session.weaknesses or [],
        suggested_improvements=session.scores.get("suggested_improvements", []) if session.scores else [],
        recommended_role_fit=session.scores.get("recommended_role_fit", "") if session.scores else "",
        transcript=session.transcript or [],
    )


# ---------- List Interviews ----------

@router.get("", response_model=InterviewListOut)
def list_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    interviews = db.query(InterviewSession).filter(
        InterviewSession.candidate_id == current_user.id
    ).order_by(InterviewSession.created_at.desc()).all()
    
    return InterviewListOut(
        items=[_session_out(i, db) for i in interviews],
        total=len(interviews),
    )


# ---------- Recruiter-Initiated Interview ----------

@router.post("/invite/{candidate_id}", response_model=InterviewSessionOut)
async def invite_candidate(
    candidate_id: uuid.UUID,
    interview_type: InterviewType = InterviewType.second_round,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter")),
):
    # Verify candidate exists
    candidate = db.query(CandidateProfile).filter(CandidateProfile.user_id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Verify recruiter has shortlisted this candidate
    shortlist = db.query(Shortlist).filter(
        Shortlist.recruiter_id == current_user.id,
        Shortlist.candidate_id == candidate_id
    ).first()
    if not shortlist:
        raise HTTPException(status_code=403, detail="Shortlist this candidate first before inviting")
    
    # Create interview session
    session = InterviewSession(
        candidate_id=candidate_id,
        recruiter_id=current_user.id,
        type=interview_type,
        status=InterviewStatus.pending,  # Candidate needs to accept/start
        transcript=[],
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    
    # Update shortlist status
    shortlist.status = "interview_sent"
    db.commit()
    
    # Log
    db.add(AuditLog(
        actor_id=current_user.id,
        action="send_interview_invite",
        resource_type="interview",
        resource_id=session.id,
        metadata_json={"candidate_id": str(candidate_id), "type": interview_type.value}
    ))
    db.commit()
    
    return _session_out(session, db)
