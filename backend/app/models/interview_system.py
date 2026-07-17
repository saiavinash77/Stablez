"""
Stablez — Interview System SQLAlchemy models.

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
    JSON,
    TypeDecorator,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.dialects.sqlite import CHAR
import uuid


# Conditional types for cross-database compatibility
class GUID(TypeDecorator):
    """Platform-independent GUID type.
    Uses PostgreSQL's UUID type, otherwise uses
    CHAR(36), storing as stringified hex values.
    """
    impl = CHAR
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(UUID(as_uuid=True))
        else:
            return dialect.type_descriptor(CHAR(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        elif dialect.name == "postgresql":
            return value
        else:
            if not isinstance(value, uuid.UUID):
                return str(uuid.UUID(value))
            else:
                return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        else:
            if not isinstance(value, uuid.UUID):
                return uuid.UUID(value)
            else:
                return value


# Use JSONB for PostgreSQL, JSON for SQLite
def JSONType():
    return JSON()

# Use ARRAY for PostgreSQL, JSON for SQLite
def ArrayType(item_type):
    return JSON()

# Use GUID for id columns
def UUIDColumn():
    return Column(GUID(), primary_key=True, default=uuid.uuid4)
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

    id = UUIDColumn()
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
    recruiter_campaigns = relationship("JobCampaign", foreign_keys="JobCampaign.recruiter_id", back_populates="recruiter")

    __table_args__ = (
        Index("ix_users_email", "email"),
    )


# ---------- Candidate Profile ----------

class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id = UUIDColumn()
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)

    # Parsed from resume / onboarding
    education = Column(JSONType(), nullable=False, default=list)
    past_roles = Column(JSONType(), nullable=False, default=list)
    projects = Column(JSONType(), nullable=False, default=list)
    skills = Column(JSONType(), nullable=False, default=dict)  # {"strong": [], "mid": [], "weak": []}
    
    # New fields for next-gen platform
    profession = Column(String(200), nullable=True)  # e.g., "ML Engineer", "Frontend Dev"
    last_company = Column(String(200), nullable=True)  # e.g., "Atlassian"
    career_start_date = Column(DateTime, nullable=True)  # For dynamic experience calculation
    project_experience_text = Column(Text, nullable=True)  # Full text for FTS and AI scoring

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
    mobile_number = Column(String(20), nullable=True)
    linkedin_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    portfolio_url = Column(String(500), nullable=True)
    onboarding_context = Column(JSONType(), nullable=True)  # Full conversation context for AI agent/interview

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id], back_populates="candidate_profile")

    __table_args__ = (
        Index("ix_candidate_profiles_user_id", "user_id"),
        Index("ix_candidate_profiles_overall_score", "overall_score"),
        Index("ix_candidate_profiles_layoff_verified", "layoff_verified"),
        Index("ix_candidate_profiles_last_company", "last_company"),  # New index
        Index("ix_candidate_profiles_profession", "profession"),  # New index
    )


# ---------- Recruiter Profile ----------

class RecruiterProfile(Base):
    __tablename__ = "recruiter_profiles"

    id = UUIDColumn()
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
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


# ---------- Job Campaign ----------

class JobCampaign(Base):
    __tablename__ = "job_campaigns"

    id = UUIDColumn()
    recruiter_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    agent_domain = Column(String(100), nullable=False)
    agent_persona = Column(String(100), nullable=False)
    custom_instructions = Column(Text, nullable=True)
    focus_skills = Column(JSONType(), nullable=False, default=list)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    recruiter = relationship("User", foreign_keys=[recruiter_id], back_populates="recruiter_campaigns")
    sessions = relationship("InterviewSession", back_populates="campaign")

    __table_args__ = (
        Index("ix_job_campaigns_recruiter_id", "recruiter_id"),
    )


# ---------- Interview Session ----------

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = UUIDColumn()
    candidate_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    recruiter_id = Column(GUID(), ForeignKey("users.id"), nullable=True)  # NULL if self-initiated
    campaign_id = Column(GUID(), ForeignKey("job_campaigns.id", ondelete="SET NULL"), nullable=True)

    type = Column(SAEnum(InterviewType, name="interview_type"), nullable=False, default=InterviewType.generalist)
    status = Column(SAEnum(InterviewStatus, name="interview_status"), nullable=False, default=InterviewStatus.pending)

    transcript = Column(JSONType(), nullable=False, default=list)  # [{role, message, timestamp}]
    scores = Column(JSONType(), nullable=True)  # {accuracy, clarity, problem_solving, overall}
    strengths = Column(ArrayType(Text), nullable=True)
    weaknesses = Column(ArrayType(Text), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)

    candidate = relationship("User", foreign_keys=[candidate_id], back_populates="candidate_interviews")
    recruiter = relationship("User", foreign_keys=[recruiter_id])
    campaign = relationship("JobCampaign", back_populates="sessions")
    questions = relationship("InterviewQuestion", back_populates="session", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_interview_sessions_candidate_id", "candidate_id"),
        Index("ix_interview_sessions_recruiter_id", "recruiter_id"),
        Index("ix_interview_sessions_status", "status"),
    )


# ---------- Interview Question ----------

class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = UUIDColumn()
    session_id = Column(GUID(), ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False)
    question_text = Column(Text, nullable=False)
    answer_text = Column(Text, nullable=True)
    order = Column(Integer, nullable=False, default=1)
    expected_topics = Column(ArrayType(Text), nullable=True)
    ai_score = Column(JSONType(), nullable=True)  # {accuracy, clarity, problem_solving}
    evaluated_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    session = relationship("InterviewSession", back_populates="questions")

    __table_args__ = (
        Index("ix_interview_questions_session_id", "session_id"),
    )


# ---------- Shortlist ----------

class Shortlist(Base):
    __tablename__ = "shortlists"

    id = UUIDColumn()
    recruiter_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    candidate_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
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

    id = UUIDColumn()
    candidate_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    agent_type = Column(SAEnum(AgentType, name="agent_type"), nullable=False, default=AgentType.career_coach)
    messages = Column(JSONType(), nullable=False, default=list)  # [{role, content, timestamp}]

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    candidate = relationship("User", foreign_keys=[candidate_id])

    __table_args__ = (
        Index("ix_agent_conversations_candidate_id", "candidate_id"),
    )


# ---------- Job Posting ----------

class JobPosting(Base):
    __tablename__ = "job_postings"

    id = UUIDColumn()
    recruiter_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    required_skills = Column(JSONType(), nullable=False, default=list)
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

    id = UUIDColumn()
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    difficulty = Column(SAEnum(CodingDifficulty, name="coding_difficulty"), nullable=False, default=CodingDifficulty.medium)
    starter_code = Column(JSONType(), nullable=False, default=dict)  # {"javascript": "...", "python": "..."}
    test_cases = Column(JSONType(), nullable=False, default=list)
    expected_topics = Column(ArrayType(Text), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# ---------- Message (In-app) ----------

class Message(Base):
    __tablename__ = "messages"

    id = UUIDColumn()
    sender_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    receiver_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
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

    id = UUIDColumn()
    candidate_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    messages = Column(JSONType(), nullable=False, default=list)  # [{role, content, timestamp}]
    extracted_data = Column(JSONType(), nullable=False, default=dict)  # Structured data extracted so far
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

    id = UUIDColumn()
    actor_id = Column(GUID(), ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(GUID(), nullable=True)
    metadata_json = Column("metadata", JSONType(), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    actor = relationship("User", foreign_keys=[actor_id])

    __table_args__ = (
        Index("ix_audit_logs_actor_id", "actor_id"),
        Index("ix_audit_logs_created_at", "created_at"),
    )


# ---------- Communities ----------

class CommunityType(str, enum.Enum):
    company = "company"  # e.g., "Atlassian Laid Off"
    profession = "profession"  # e.g., "Frontend Developers"
    tech_stack = "tech_stack"  # e.g., "React Developers"
    industry = "industry"  # e.g., "FinTech"


class Community(Base):
    __tablename__ = "communities"

    id = UUIDColumn()
    name = Column(String(200), nullable=False, unique=True)
    slug = Column(String(200), nullable=False, unique=True)
    description = Column(Text, nullable=False, default="")
    skill_tags = Column(JSONType(), nullable=False, default=list)  # ["react", "typescript"]
    member_count = Column(Integer, nullable=False, default=0)
    
    # New fields for community type
    type = Column(SAEnum(CommunityType, name="community_type"), nullable=False, default=CommunityType.profession)
    associated_company = Column(String(200), nullable=True)  # For company-type communities
    associated_profession = Column(String(200), nullable=True)  # For profession-type communities

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    posts = relationship("CommunityPost", back_populates="community", cascade="all, delete-orphan")
    memberships = relationship("CommunityMembership", back_populates="community", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_communities_slug", "slug"),
        Index("ix_communities_skill_tags", "skill_tags", postgresql_using="gin"),
        Index("ix_communities_type", "type"),
        Index("ix_communities_associated_company", "associated_company"),
        Index("ix_communities_associated_profession", "associated_profession"),
    )


class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = UUIDColumn()
    community_id = Column(GUID(), ForeignKey("communities.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    content = Column(Text, nullable=False)
    media_urls = Column(JSONType(), nullable=False, default=list)  # ["https://..."]
    likes = Column(JSONType(), nullable=False, default=list)  # [user_id, user_id, ...]
    comments = Column(JSONType(), nullable=False, default=list)  # [{user_id, content, created_at}]
    comments_count = Column(Integer, nullable=False, default=0)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    community = relationship("Community", back_populates="posts")
    user = relationship("User", foreign_keys=[user_id])

    __table_args__ = (
        Index("ix_community_posts_community_id", "community_id"),
        Index("ix_community_posts_user_id", "user_id"),
        Index("ix_community_posts_created_at", "created_at"),
    )


class CommunityMembership(Base):
    __tablename__ = "community_memberships"

    id = UUIDColumn()
    community_id = Column(GUID(), ForeignKey("communities.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), nullable=False, default="member")  # member, moderator, admin

    joined_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    community = relationship("Community", back_populates="memberships")
    user = relationship("User", foreign_keys=[user_id])

    __table_args__ = (
        UniqueConstraint("community_id", "user_id", name="uq_membership_community_user"),
        Index("ix_community_memberships_community_id", "community_id"),
        Index("ix_community_memberships_user_id", "user_id"),
    )
