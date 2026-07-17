"""
Onboarding Chat Router — AI-driven conversational onboarding.

Endpoints:
- POST /start — Start a new onboarding conversation
- POST /message — Send a message, get AI response
- POST /confirm — Confirm summary and save to CandidateProfile
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.deps import get_current_user
from app.models.interview_system import (
    User, CandidateProfile, OnboardingConversation, AuditLog, Community, CommunityMembership
)
from app.schemas.interview_system import (
    OnboardingStartResponse, OnboardingMessageRequest,
    OnboardingMessageResponse, OnboardingConfirmRequest,
    CandidateProfileOut,
)
from app.services.onboarding_service import onboarding_service

router = APIRouter()


@router.post("/start", response_model=OnboardingStartResponse)
async def start_onboarding(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new onboarding conversation."""
    # Check if candidate already has a completed profile
    existing_profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()
    if existing_profile and existing_profile.interview_ready:
        raise HTTPException(
            status_code=400,
            detail="Profile already completed. Use the dashboard."
        )

    # Check for existing incomplete conversation
    existing_conv = db.query(OnboardingConversation).filter(
        OnboardingConversation.candidate_id == current_user.id,
        OnboardingConversation.is_complete == False,
    ).first()

    if existing_conv:
        # Resume existing conversation - return the last AI message
        messages = existing_conv.messages or []
        last_ai_msg = None
        for msg in reversed(messages):
            if msg.get("role") == "ai":
                last_ai_msg = msg.get("content", "")
                break
        # If we found an AI message, return it; otherwise return welcome message
        return OnboardingStartResponse(
            conversation_id=existing_conv.id,
            ai_message=last_ai_msg or onboarding_service.get_welcome_message(current_user.name),
        )

    # Create new conversation
    welcome = onboarding_service.get_welcome_message(current_user.name)
    conversation = OnboardingConversation(
        candidate_id=current_user.id,
        messages=[{"role": "ai", "content": welcome, "timestamp": datetime.utcnow().isoformat()}],
        extracted_data={},
        is_complete=False,
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return OnboardingStartResponse(
        conversation_id=conversation.id,
        ai_message=welcome,
    )


@router.post("/message", response_model=OnboardingMessageResponse)
async def send_message(
    payload: OnboardingMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Send a message and get AI response."""
    conversation = db.query(OnboardingConversation).filter(
        OnboardingConversation.id == payload.conversation_id,
        OnboardingConversation.candidate_id == current_user.id,
    ).first()

    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if conversation.is_complete:
        raise HTTPException(status_code=400, detail="Conversation already completed")

    # Add candidate message to history
    messages = conversation.messages or []
    messages.append({
        "role": "candidate",
        "content": payload.message,
        "timestamp": datetime.utcnow().isoformat(),
    })

    # Process with AI
    result = await onboarding_service.process_message(
        candidate_name=current_user.name,
        conversation_history=messages,
        candidate_message=payload.message,
        current_extracted=conversation.extracted_data or {},
    )

    # Add AI response to history
    ai_message = result["response"]
    messages.append({
        "role": "ai",
        "content": ai_message,
        "timestamp": datetime.utcnow().isoformat(),
    })

    # Update conversation
    conversation.messages = messages
    conversation.extracted_data = result.get("extracted", conversation.extracted_data)
    if result.get("is_complete"):
        conversation.is_complete = True

    # Force SQLAlchemy to detect JSONB mutation
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(conversation, "messages")
    flag_modified(conversation, "extracted_data")

    db.commit()
    db.refresh(conversation)

    # Build summary if complete
    summary = None
    if result.get("is_complete"):
        summary = onboarding_service.build_summary(conversation.extracted_data)

    return OnboardingMessageResponse(
        ai_message=ai_message,
        extracted_data=conversation.extracted_data,
        is_complete=result.get("is_complete", False),
        summary=summary,
    )


@router.post("/confirm")
async def confirm_onboarding(
    payload: OnboardingConfirmRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Confirm the onboarding summary and create/update the CandidateProfile."""
    conversation = db.query(OnboardingConversation).filter(
        OnboardingConversation.id == payload.conversation_id,
        OnboardingConversation.candidate_id == current_user.id,
    ).first()

    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if not conversation.is_complete:
        raise HTTPException(status_code=400, detail="Conversation is not complete yet")

    data = conversation.extracted_data or {}

    # Check if profile already exists (update it) or create new
    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not profile:
        profile = CandidateProfile(user_id=current_user.id)
        db.add(profile)

    # Map extracted data to profile fields
    profile.education = data.get("education", [])
    profile.past_roles = data.get("past_roles", [])
    profile.projects = data.get("projects", [])
    profile.skills = data.get("skills", {"strong": [], "mid": [], "weak": []})
    profile.layoff_reason = data.get("layoff_reason", "")
    profile.desired_role = data.get("desired_role", "")
    profile.linkedin_url = data.get("linkedin_url", "")
    profile.github_url = data.get("github_url", "")
    profile.portfolio_url = data.get("portfolio_url", "")
    profile.last_company = data.get("last_company", "")  # New field
    profile.profession = data.get("profession", "")  # New field
    profile.interview_ready = True

    # Store full conversation context for interview & agent use
    profile.onboarding_context = {
        "conversation_id": str(conversation.id),
        "messages": conversation.messages,
        "extracted_data": data,
        "completed_at": datetime.utcnow().isoformat(),
    }

    db.commit()
    db.refresh(profile)

    # ------------------------------
    # AUTOMATIC COMMUNITY ASSIGNMENT
    # ------------------------------
    # Assign to company-based community if last_company is provided
    if profile.last_company:
        # Check if community exists
        company_community = db.query(Community).filter(
            Community.type == "company",
            Community.associated_company == profile.last_company,
        ).first()

        if not company_community:
            # Create new company community
            company_slug = profile.last_company.lower().replace(" ", "-")
            company_community = Community(
                name=f"{profile.last_company} Laid Off",
                slug=company_slug,
                description=f"A community for professionals laid off from {profile.last_company}.",
                skill_tags=[],
                type="company",
                associated_company=profile.last_company,
            )
            db.add(company_community)
            db.commit()
            db.refresh(company_community)

        # Check if already a member
        existing_membership = db.query(CommunityMembership).filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.community_id == company_community.id,
        ).first()

        if not existing_membership:
            # Add membership
            membership = CommunityMembership(
                user_id=current_user.id,
                community_id=company_community.id,
                role="member",
            )
            db.add(membership)
            # Increment member count
            company_community.member_count += 1
            db.commit()

    # Assign to profession-based community if profession is provided
    if profile.profession:
        # Check if community exists
        profession_community = db.query(Community).filter(
            Community.type == "profession",
            Community.associated_profession == profile.profession,
        ).first()

        if not profession_community:
            # Create new profession community
            profession_slug = profile.profession.lower().replace(" ", "-")
            profession_community = Community(
                name=f"{profile.profession} Community",
                slug=profession_slug,
                description=f"A community for {profile.profession} professionals.",
                skill_tags=[],
                type="profession",
                associated_profession=profile.profession,
            )
            db.add(profession_community)
            db.commit()
            db.refresh(profession_community)

        # Check if already a member
        existing_membership = db.query(CommunityMembership).filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.community_id == profession_community.id,
        ).first()

        if not existing_membership:
            # Add membership
            membership = CommunityMembership(
                user_id=current_user.id,
                community_id=profession_community.id,
                role="member",
            )
            db.add(membership)
            # Increment member count
            profession_community.member_count += 1
            db.commit()

    # Audit log
    db.add(AuditLog(
        actor_id=current_user.id,
        action="onboarding_chat_completed",
        resource_type="candidate_profile",
        resource_id=profile.id,
    ))
    db.commit()

    return {"status": "ok", "message": "Profile saved successfully", "profile_id": str(profile.id)}
