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

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request, Form
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.core.exceptions import NotFoundException, BadRequestException, UnauthorizedException
from app.models.interview_system import (
    User, CandidateProfile, InterviewSession, InterviewQuestion,
    InterviewType, InterviewStatus, AuditLog, Shortlist, ShortlistStatus, JobCampaign
)
from app.schemas.interview_system import (
    InterviewStartRequest, InterviewSessionOut, InterviewQuestionOut,
    AnswerSubmitRequest, ScorecardOut, InterviewListOut
)
from app.services.ai_interview import ai_service
from app.services.voice_service import voice_service

limiter = Limiter(key_func=get_remote_address)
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
@limiter.limit("10/minute")  # Limit to 10 interview starts per minute per user
async def start_interview(
    request: Request,
    payload: InterviewStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify candidate profile exists
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if not profile:
        raise BadRequestException("Complete onboarding before starting an interview")
    if not profile.interview_ready:
        raise BadRequestException("Profile not marked as interview-ready")
    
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
    
    # Build candidate context from onboarding
    candidate_context = profile.__dict__.copy()
    if profile.onboarding_context:
        candidate_context["onboarding_context"] = profile.onboarding_context

    # Generate first question
    question_data = await ai_service.generate_question(
        candidate_profile=candidate_context,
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
    flag_modified(session, "transcript")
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
    
    # Authorization: candidate can see their own, recruiter who created it, or admin
    if (
        session.candidate_id != current_user.id
        and session.recruiter_id != current_user.id
        and current_user.role.value != "admin"
    ):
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
    flag_modified(session, "transcript")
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
        
        # Build candidate context from onboarding
        candidate_context = profile.__dict__.copy() if profile else {}
        if profile and profile.onboarding_context:
            candidate_context["onboarding_context"] = profile.onboarding_context

        summary = await ai_service.generate_summary(
            candidate_profile=candidate_context,
            transcript=summary_transcript,
        )
        
        session.scores = summary.get("scores", {})
        session.scores["overall"] = summary.get("overall_score", 0)
        session.strengths = summary.get("strengths", [])
        session.weaknesses = summary.get("weaknesses", [])
        flag_modified(session, "scores")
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
        
        # Build candidate context from onboarding for next question
        candidate_context = profile.__dict__.copy() if profile else {}
        if profile and profile.onboarding_context:
            candidate_context["onboarding_context"] = profile.onboarding_context
        
        next_q_data = await ai_service.generate_question(
            candidate_profile=candidate_context,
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
        flag_modified(session, "transcript")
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
    if (
        session.candidate_id != current_user.id
        and session.recruiter_id != current_user.id
        and current_user.role.value != "admin"
    ):
        raise HTTPException(status_code=403, detail="Not authorized")
    if session.status != InterviewStatus.completed:
        raise HTTPException(status_code=400, detail="Interview not yet completed")
    
    return ScorecardOut(
        session_id=session.id,
        type=session.type.value,
        overall_score=session.scores.get("overall", 0) if session.scores else 0,
        max_score=20.0,
        scores=session.scores or {},
        strengths=session.strengths or [],
        weaknesses=session.weaknesses or [],
        suggested_improvements=session.scores.get("suggested_improvements", []) if session.scores else [],
        recommended_role_fit=session.scores.get("recommended_role_fit", "") if session.scores else "",
        transcript=session.transcript or [],
        created_at=session.created_at,
        completed_at=session.completed_at,
    )


# ---------- List Interviews ----------

@router.get("", response_model=InterviewListOut)
def list_interviews(
    candidate_id: Optional[uuid.UUID] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role.value in ("recruiter", "admin"):
        if not candidate_id:
            raise HTTPException(status_code=400, detail="candidate_id query parameter is required for recruiters")
        target_id = candidate_id
    else:
        target_id = current_user.id

    interviews = db.query(InterviewSession).filter(
        InterviewSession.candidate_id == target_id
    ).order_by(InterviewSession.created_at.desc()).all()
    
    return InterviewListOut(
        items=[_session_out(i, db) for i in interviews],
        total=len(interviews),
    )



# ---------- Voice Interview Flow ----------

@router.post("/start-voice")
async def start_voice_interview(
    payload: InterviewStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a voice interview. Returns first question text + audio (base64)."""
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Complete onboarding before starting an interview")
    if not profile.interview_ready:
        raise HTTPException(status_code=400, detail="Profile not marked as interview-ready")

    # Check for existing in-progress session or fetch invited session
    if payload.session_id:
        session = db.query(InterviewSession).filter(
            InterviewSession.id == payload.session_id,
            InterviewSession.candidate_id == current_user.id
        ).first()
        if not session:
            raise HTTPException(status_code=404, detail="Interview session not found")
        if session.status == InterviewStatus.completed:
            raise HTTPException(status_code=400, detail="Interview is already completed")
        
        # If already in progress, return it
        if session.status == InterviewStatus.in_progress:
            session_data = _session_out(session, db)
            unanswered = [q for q in session_data.questions if q.answer_text is None]
            question_text = unanswered[0].question_text if unanswered else "Interview in progress."
            try:
                audio_b64 = await voice_service.synthesize_speech_base64(question_text)
            except Exception:
                audio_b64 = None
            return {
                "session": session_data.model_dump(mode="json"),
                "current_question_text": question_text,
                "current_question_audio": audio_b64,
            }
        
        # Mark it in_progress
        session.status = InterviewStatus.in_progress
        db.commit()
        db.refresh(session)
    else:
        # Check for existing in-progress session
        existing = db.query(InterviewSession).filter(
            InterviewSession.candidate_id == current_user.id,
            InterviewSession.status == InterviewStatus.in_progress
        ).first()
        if existing:
            # Return existing session with audio for latest unanswered question
            session_data = _session_out(existing, db)
            unanswered = [q for q in session_data.questions if q.answer_text is None]
            question_text = unanswered[0].question_text if unanswered else "Interview in progress."
            try:
                audio_b64 = await voice_service.synthesize_speech_base64(question_text)
            except Exception:
                audio_b64 = None
            return {
                "session": session_data.model_dump(mode="json"),
                "current_question_text": question_text,
                "current_question_audio": audio_b64,
            }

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

    # Build candidate context from onboarding
    candidate_context = profile.__dict__.copy()
    if profile.onboarding_context:
        candidate_context["onboarding_context"] = profile.onboarding_context

    # Fetch campaign details if linked
    agent_domain = None
    agent_persona = None
    custom_instructions = None
    if session.campaign_id:
        campaign = db.query(JobCampaign).filter(JobCampaign.id == session.campaign_id).first()
        if campaign:
            agent_domain = campaign.agent_domain
            agent_persona = campaign.agent_persona
            custom_instructions = campaign.custom_instructions

    # Generate first question using onboarding context + campaign instructions
    question_data = await ai_service.generate_question(
        candidate_profile=candidate_context,
        question_number=1,
        previous_questions=[],
        interview_type=payload.type.value if not session.campaign_id else "coding",
        agent_domain=agent_domain,
        agent_persona=agent_persona,
        custom_instructions=custom_instructions,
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
    flag_modified(session, "transcript")
    db.commit()

    # Synthesize first question as audio
    try:
        audio_b64 = await voice_service.synthesize_speech_base64(question_data["question_text"])
    except Exception as e:
        print(f"TTS failed for first question: {e}")
        audio_b64 = None

    session_data = _session_out(session, db)
    return {
        "session": session_data.model_dump(mode="json"),
        "current_question_text": question_data["question_text"],
        "current_question_audio": audio_b64,
    }


@router.post("/{session_id}/voice-answer")
async def submit_voice_answer(
    session_id: uuid.UUID,
    audio: UploadFile = File(None),  # Make audio optional
    text: str = Form(None),        # Add optional text field
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit an answer.

    Accepts audio file or text, evaluates via AI,
    generates next question, synthesizes it as audio.
    """
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview not found")
    if session.candidate_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your interview")
    if session.status != InterviewStatus.in_progress:
        raise HTTPException(status_code=400, detail="Interview is not in progress")

    # Find current unanswered question
    question = db.query(InterviewQuestion).filter(
        InterviewQuestion.session_id == session_id,
        InterviewQuestion.answer_text == None,
    ).order_by(InterviewQuestion.order).first()

    if not question:
        raise HTTPException(status_code=400, detail="No unanswered question found")

    # Get transcript text either from audio or directly from text
    transcript_text = ""
    if text and text.strip():
        transcript_text = text.strip()
    elif audio:
        audio_bytes = await audio.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Empty audio file")
        mime_type = audio.content_type or "audio/webm"
        try:
            transcript_text = await voice_service.transcribe_audio(audio_bytes, mime_type)
        except Exception as e:
            print(f"Transcription failed: {e}")
            raise HTTPException(status_code=502, detail="Failed to transcribe audio")
    else:
        raise HTTPException(status_code=400, detail="Either audio or text is required")

    if not transcript_text.strip():
        return {
            "transcript_text": "",
            "error": "Could not process answer. Please try again.",
            "is_complete": False,
        }

    # Save answer
    question.answer_text = transcript_text
    db.commit()

    # Evaluate answer
    eval_result = await ai_service.evaluate_answer(
        question_text=question.question_text,
        expected_topics=question.expected_topics or [],
        answer_text=transcript_text,
    )

    question.ai_score = eval_result
    question.evaluated_at = datetime.utcnow()
    db.commit()

    # Update transcript
    transcript = session.transcript or []
    transcript.append({
        "role": "candidate",
        "message": transcript_text,
        "timestamp": datetime.utcnow().isoformat(),
    })
    session.transcript = transcript
    flag_modified(session, "transcript")
    db.commit()

    # Check question count
    question_count = db.query(InterviewQuestion).filter(
        InterviewQuestion.session_id == session_id
    ).count()

    next_question_text = None
    next_question_audio = None
    is_complete = False

    if question_count >= 5:
        # Complete interview
        session.status = InterviewStatus.completed
        session.completed_at = datetime.utcnow()

        profile = db.query(CandidateProfile).filter(
            CandidateProfile.user_id == current_user.id
        ).first()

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
        flag_modified(session, "scores")
        db.commit()

        if profile:
            profile.overall_score = summary.get("overall_score", 0)
            db.commit()

        is_complete = True
    else:
        # Generate next question
        previous_questions = [q.question_text for q in db.query(InterviewQuestion).filter(
            InterviewQuestion.session_id == session_id
        ).order_by(InterviewQuestion.order).all()]

        profile = db.query(CandidateProfile).filter(
            CandidateProfile.user_id == current_user.id
        ).first()

        candidate_context = profile.__dict__.copy() if profile else {}
        if profile and profile.onboarding_context:
            candidate_context["onboarding_context"] = profile.onboarding_context

        agent_domain = None
        agent_persona = None
        custom_instructions = None
        if session.campaign_id:
            campaign = db.query(JobCampaign).filter(JobCampaign.id == session.campaign_id).first()
            if campaign:
                agent_domain = campaign.agent_domain
                agent_persona = campaign.agent_persona
                custom_instructions = campaign.custom_instructions

        next_q_data = await ai_service.generate_question(
            candidate_profile=candidate_context,
            question_number=question_count + 1,
            previous_questions=previous_questions,
            interview_type=session.type.value,
            agent_domain=agent_domain,
            agent_persona=agent_persona,
            custom_instructions=custom_instructions,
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
        flag_modified(session, "transcript")
        db.commit()

        next_question_text = next_q_data["question_text"]

        # Synthesize next question audio
        try:
            next_question_audio = await voice_service.synthesize_speech_base64(next_question_text)
        except Exception as e:
            print(f"TTS failed for next question: {e}")
            next_question_audio = None

    session_data = _session_out(session, db)
    return {
        "session": session_data.model_dump(mode="json"),
        "transcript_text": transcript_text,
        "evaluation": eval_result,
        "next_question_text": next_question_text,
        "next_question_audio": next_question_audio,
        "is_complete": is_complete,
    }


@router.post("/{session_id}/finish")
async def finish_interview_early(
    session_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate")),
):
    """Finish an interview early, mark complete and generate summary."""
    print(f"[DEBUG] finish_interview_early called for session: {session_id}, user: {current_user.id}")
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.candidate_id == current_user.id,
    ).first()
    if not session:
        print("[DEBUG] Session not found")
        raise HTTPException(status_code=404, detail="Interview session not found")
    if session.status == InterviewStatus.completed:
        print("[DEBUG] Session already completed")
        raise HTTPException(status_code=400, detail="Interview already completed")
    
    print(f"[DEBUG] Found session: {session.id}, status: {session.status}")
    
    # Mark as completed
    session.status = InterviewStatus.completed
    db.commit()
    db.refresh(session)

    print("[DEBUG] Session marked as completed")

    # Generate summary with existing questions
    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()
    print(f"[DEBUG] Found profile: {profile.id if profile else None}")

    all_questions = db.query(InterviewQuestion).filter(
        InterviewQuestion.session_id == session_id
    ).order_by(InterviewQuestion.order).all()
    print(f"[DEBUG] Found {len(all_questions)} questions")

    summary_transcript = []
    for q in all_questions:
        summary_transcript.append({
            "question": q.question_text,
            "answer": q.answer_text or "",
            "scores": q.ai_score or {},
        })

    # If no AI service configured, create a simple summary
    try:
        summary = await ai_service.generate_summary(
            candidate_profile=profile.__dict__ if profile else {},
            transcript=summary_transcript,
        )
        print(f"[DEBUG] AI summary: {summary}")
    except Exception as e:
        print(f"[DEBUG] AI summary failed: {e}")
        summary = {
            "scores": {"overall": 0},
            "strengths": [],
            "weaknesses": [],
            "overall_score": 0,
        }

    session.scores = summary.get("scores", {})
    session.scores["overall"] = summary.get("overall_score", 0)
    session.strengths = summary.get("strengths", [])
    session.weaknesses = summary.get("weaknesses", [])
    flag_modified(session, "scores")
    db.commit()

    if profile:
        profile.overall_score = summary.get("overall_score", 0)
        db.commit()

    session_data = _session_out(session, db)
    print("[DEBUG] Returning session")
    return {
        "session": session_data.model_dump(mode="json"),
        "is_complete": True,
    }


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
    shortlist.status = ShortlistStatus.interview_sent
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
