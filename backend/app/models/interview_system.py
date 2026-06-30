"""
Layoff Rescue — Interview System SQLAlchemy models.

Drop into app/models/ alongside your existing models.
Assumes a `User` model already exists with a UUID primary key `id`.
"""

import uuid
import enum
from datetime import datetime
from typing import Optional, List

from sqlalchemy import (
    Column,
    String,
    Text,
    Integer,
    Numeric,
    DateTime,
    ForeignKey,
    Enum as SAEnum,
    Boolean,
    UniqueConstraint,
    Index,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import relationship

from app.db.session import Base


# ---------- Enums ----------

class UserRole(str, enum.Enum):
    candidate = "candidate"
    recruiter = "recruiter"
    admin = "admin"

class InterviewType(str, enum.Enum):
    generalist = "generalist"
    coding = "coding"
    system_design = "system_design"
    behavioral = "behavioral"
    second_round = "second_round"

class InterviewStatus(str, enum.Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    rejected = "rejected"

class ShortlistStatus(str, enum.Enum):
    shortlisted = "shortlisted"
    interview_sent = "interview_sent"
    accepted = "accepted"
    rejected = "rejected"

class AgentType(str, enum.Enum):
    career_coach = "career_coach"
    tech_mentor = "tech_mentor"
    interview_prep = "interview_prep"

class CodingDifficulty(str, enum.Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


# ---------- User ----------

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    role = Column(SAEnum(UserRole, name="user_role"), nullable=False, default=UserRole.candidate)
    password_hash = Column(String(255), nullable=True)
    email_verified = Column(Boolean, nullable=False, default=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    candidate_profile = relationship("CandidateProfile", back_populates="user", uselist=False)
    recruiter_profile = relationship("RecruiterProfile", back_populates="user", uselist=False)
    candidate_interviews = relationship("InterviewSession", foreign_keys="InterviewSession.candidate_id", back_populates="candidate")
    recruiter_shortlists = relationship("Shortlist", foreign_keys="Shortlist.recruiter_id", back_populates="recruiter")
    candidate_shortlists = relationship("Shortlist", foreign_keys="Shortlist.candidate_id", back_populates="candidate")
    recruiter_jobs = relationship("JobPosting", foreign_keys="JobPosting.recruiter_id", back_populates="recruiter")

    __table_args__ = (
        Index("ix_users_email", "email"),
    )


# ---------- Candidate Profile ----------

class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)

    # Parsed from resume / onboarding
    education = Column(JSONB, nullable=False, default=list)
    past_roles = Column(JSONB, nullable=False, default=list)
    projects = Column(JSONB, nullable=False, default=list)
    skills = Column(JSONB, nullable=False, default=dict)  # {"strong": [], "mid": [], "weak": []}

    # Files
    resume_url = Column(String(500), nullable=True)
    layoff_proof_url = Column(String(500), nullable=True)
    layoff_verified = Column(Boolean, nullable=False, default=False)

    # Interview readiness
    interview_ready = Column(Boolean, nullable=False, default=False)
    overall_score = Column(Numeric(4, 2), nullable=True)  # e.g., 17.50

    # Agent assignment
    agent_type = Column(SAEnum(AgentType, name="agent_type"), nullable=True)

    # Onboarding chat fields
    layoff_reason = Column(Text, nullable=True)
    desired_role = Column(String(300), nullable=True)
    linkedin_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    portfolio_url = Column(String(500), nullable=True)
    onboarding_context = Column(JSONB, nullable=True)  # Full conversation context for AI agent/interview

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id], back_populates="candidate_profile")

    __table_args__ = (
        Index("ix_candidate_profiles_user_id", "user_id"),
        Index("ix_candidate_profiles_overall_score", "overall_score"),
        Index("ix_candidate_profiles_layoff_verified", "layoff_verified"),
    )


# ---------- Recruiter Profile ----------

class RecruiterProfile(Base):
    __tablename__ = "recruiter_profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    company_name = Column(String(200), nullable=False)
    company_website = Column(String(300), nullable=True)
    company_verified = Column(Boolean, nullable=False, default=False)
    job_title = Column(String(200), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id], back_populates="recruiter_profile")

    __table_args__ = (
        Index("ix_recruiter_profiles_user_id", "user_id"),
    )


# ---------- Interview Session ----------

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)  # NULL if self-initiated

    type = Column(SAEnum(InterviewType, name="interview_type"), nullable=False, default=InterviewType.generalist)
    status = Column(SAEnum(InterviewStatus, name="interview_status"), nullable=False, default=InterviewStatus.pending)

    transcript = Column(JSONB, nullable=False, default=list)  # [{role, message, timestamp}]
    scores = Column(JSONB, nullable=True)  # {accuracy, clarity, problem_solving, overall}
    strengths = Column(ARRAY(Text), nullable=True)
    weaknesses = Column(ARRAY(Text), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)

    candidate = relationship("User", foreign_keys=[candidate_id], back_populates="candidate_interviews")
    recruiter = relationship("User", foreign_keys=[recruiter_id])
    questions = relationship("InterviewQuestion", back_populates="session", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_interview_sessions_candidate_id", "candidate_id"),
        Index("ix_interview_sessions_recruiter_id", "recruiter_id"),
        Index("ix_interview_sessions_status", "status"),
    )


# ---------- Interview Question ----------

class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False)
    question_text = Column(Text, nullable=False)
    answer_text = Column(Text, nullable=True)
    order = Column(Integer, nullable=False, default=1)
    expected_topics = Column(ARRAY(Text), nullable=True)
    ai_score = Column(JSONB, nullable=True)  # {accuracy, clarity, problem_solving}
    evaluated_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("InterviewSession", back_populates="questions")

    __table_args__ = (
        Index("ix_interview_questions_session_id", "session_id"),
    )


# ---------- Shortlist ----------

class Shortlist(Base):
    __tablename__ = "shortlists"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    status = Column(SAEnum(ShortlistStatus, name="shortlist_status"), nullable=False, default=ShortlistStatus.shortlisted)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    recruiter = relationship("User", foreign_keys=[recruiter_id], back_populates="recruiter_shortlists")
    candidate = relationship("User", foreign_keys=[candidate_id], back_populates="candidate_shortlists")

    __table_args__ = (
        UniqueConstraint("recruiter_id", "candidate_id", name="uq_shortlist_recruiter_candidate"),
        Index("ix_shortlists_recruiter_id", "recruiter_id"),
        Index("ix_shortlists_candidate_id", "candidate_id"),
    )


# ---------- Agent Conversation ----------

class AgentConversation(Base):
    __tablename__ = "agent_conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    agent_type = Column(SAEnum(AgentType, name="agent_type"), nullable=False, default=AgentType.career_coach)
    messages = Column(JSONB, nullable=False, default=list)  # [{role, content, timestamp}]

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    candidate = relationship("User", foreign_keys=[candidate_id])

    __table_args__ = (
        Index("ix_agent_conversations_candidate_id", "candidate_id"),
    )


# ---------- Job Posting ----------

class JobPosting(Base):
    __tablename__ = "job_postings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    required_skills = Column(JSONB, nullable=False, default=list)
    experience_level = Column(String(50), nullable=True)
    location = Column(String(200), nullable=True)
    salary_range = Column(String(100), nullable=True)
    status = Column(String(50), nullable=False, default="open")

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    recruiter = relationship("User", foreign_keys=[recruiter_id], back_populates="recruiter_jobs")

    __table_args__ = (
        Index("ix_job_postings_recruiter_id", "recruiter_id"),
        Index("ix_job_postings_status", "status"),
    )


# ---------- Coding Problem ----------

class CodingProblem(Base):
    __tablename__ = "coding_problems"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    difficulty = Column(SAEnum(CodingDifficulty, name="coding_difficulty"), nullable=False, default=CodingDifficulty.medium)
    starter_code = Column(JSONB, nullable=False, default=dict)  # {"javascript": "...", "python": "..."}
    test_cases = Column(JSONB, nullable=False, default=list)
    expected_topics = Column(ARRAY(Text), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# ---------- Message (In-app) ----------

class Message(Base):
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    receiver_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    read_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])

    __table_args__ = (
        Index("ix_messages_sender_id", "sender_id"),
        Index("ix_messages_receiver_id", "receiver_id"),
        Index("ix_messages_conversation", "sender_id", "receiver_id", "created_at"),
    )


# ---------- Onboarding Conversation ----------

class OnboardingConversation(Base):
    __tablename__ = "onboarding_conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    messages = Column(JSONB, nullable=False, default=list)  # [{role, content, timestamp}]
    extracted_data = Column(JSONB, nullable=False, default=dict)  # Structured data extracted so far
    is_complete = Column(Boolean, nullable=False, default=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    candidate = relationship("User", foreign_keys=[candidate_id])

    __table_args__ = (
        Index("ix_onboarding_conversations_candidate_id", "candidate_id"),
    )


# ---------- Audit Log ----------

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(UUID(as_uuid=True), nullable=True)
    metadata_json = Column("metadata", JSONB, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    actor = relationship("User", foreign_keys=[actor_id])

    __table_args__ = (
        Index("ix_audit_logs_actor_id", "actor_id"),
        Index("ix_audit_logs_created_at", "created_at"),
    )
