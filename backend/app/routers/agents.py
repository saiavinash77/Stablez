"""
Agent Router — AI partner chat for candidates.
"""

import uuid
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.models.interview_system import (
    User, CandidateProfile, AgentConversation, AgentType
)
from app.schemas.interview_system import (
    AgentMessageRequest, AgentConversationOut, UpskillingRecommendation
)
from app.services.ai_interview import ai_service

router = APIRouter()


@router.get("/conversation", response_model=AgentConversationOut)
def get_conversation(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get or create the candidate's agent conversation."""
    conversation = db.query(AgentConversation).filter(
        AgentConversation.candidate_id == current_user.id
    ).first()
    
    if not conversation:
        # Create with welcome message
        conversation = AgentConversation(
            candidate_id=current_user.id,
            agent_type=AgentType.career_coach,
            messages=[{
                "role": "agent",
                "content": "Hi! I'm your career coach. I can help you prepare for interviews, suggest skills to improve, and guide you through your job search. What would you like to work on?",
                "timestamp": datetime.utcnow().isoformat(),
            }],
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
    
    return AgentConversationOut(
        id=conversation.id,
        candidate_id=conversation.candidate_id,
        agent_type=conversation.agent_type.value,
        messages=conversation.messages or [],
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
    )


@router.post("/message", response_model=AgentConversationOut)
async def send_message(
    payload: AgentMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversation = db.query(AgentConversation).filter(
        AgentConversation.candidate_id == current_user.id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found. GET /conversation first.")
    
    # Get candidate profile for context
    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()
    
    # Add user message
    messages = conversation.messages or []
    messages.append({
        "role": "candidate",
        "content": payload.message,
        "timestamp": datetime.utcnow().isoformat(),
    })
    
    # Call AI
    ai_response = await ai_service.agent_chat(
        conversation_history=messages,
        candidate_profile=profile.__dict__ if profile else {},
        latest_message=payload.message,
    )
    
    # Add AI response
    messages.append({
        "role": "agent",
        "content": ai_response,
        "timestamp": datetime.utcnow().isoformat(),
    })
    
    conversation.messages = messages
    db.commit()
    db.refresh(conversation)
    
    return AgentConversationOut(
        id=conversation.id,
        candidate_id=conversation.candidate_id,
        agent_type=conversation.agent_type.value,
        messages=conversation.messages,
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
    )


@router.get("/recommendations")
def get_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get upskilling recommendations based on weak skills."""
    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    skills = profile.skills or {}
    weak_skills = skills.get("weak", [])
    
    # Simple static recommendations for MVP
    # In production, these would be AI-generated or pulled from a database
    recommendations = []
    
    for skill in weak_skills[:5]:
        recommendations.append(UpskillingRecommendation(
            title=f"Improve your {skill}",
            description=f"Practice {skill} with hands-on projects and mock interview questions.",
            resource_url=f"https://www.google.com/search?q={skill}+tutorial+free",
            priority="high" if skill in weak_skills[:2] else "medium",
        ))
    
    return {
        "recommendations": [r.model_dump() for r in recommendations],
        "weak_skills": weak_skills,
    }
