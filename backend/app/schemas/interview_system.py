"""
Stablez — Interview System Pydantic schemas.
"""

import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from enum import Enum

from pydantic import BaseModel, Field, ConfigDict, EmailStr, HttpUrl, field_validator


# ---------- Enums (mirrored for validation) ----------

class InterviewType(str, Enum):
    generalist = "generalist"
    coding = "coding"
    system_design = "system_design"
    behavioral = "behavioral"
    second_round = "second_round"

class InterviewStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    rejected = "rejected"

class ShortlistStatus(str, Enum):
    shortlisted = "shortlisted"
    interview_sent = "interview_sent"
    accepted = "accepted"
    rejected = "rejected"

class AgentType(str, Enum):
    career_coach = "career_coach"
    tech_mentor = "tech_mentor"
    interview_prep = "interview_prep"

class CodingDifficulty(str, Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


# ---------- Candidate Onboarding ----------

class EducationEntry(BaseModel):
    school: str
    degree: str
    year: int

class PastRoleEntry(BaseModel):
    company: str
    title: str
    duration: str
    description: str

class ProjectEntry(BaseModel):
    name: str
    tech_stack: List[str] = []
    description: str
    link: Optional[str] = None

class SkillsRating(BaseModel):
    strong: List[str] = []
    mid: List[str] = []
    weak: List[str] = []

class CandidateOnboarding(BaseModel):
    education: List[EducationEntry] = []
    past_roles: List[PastRoleEntry] = []
    projects: List[ProjectEntry] = []
    skills: SkillsRating = SkillsRating()
    resume_url: Optional[str] = None
    layoff_proof_url: Optional[str] = None

class CandidateProfileUpdate(BaseModel):
    education: Optional[List[EducationEntry]] = None
    past_roles: Optional[List[PastRoleEntry]] = None
    projects: Optional[List[ProjectEntry]] = None
    skills: Optional[SkillsRating] = None
    resume_url: Optional[str] = None
    interview_ready: Optional[bool] = None
    layoff_reason: Optional[str] = None
    desired_role: Optional[str] = None
    mobile_number: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    profession: Optional[str] = None
    last_company: Optional[str] = None


# ---------- Onboarding Chat ----------

class OnboardingStartResponse(BaseModel):
    conversation_id: uuid.UUID
    ai_message: str

class OnboardingMessageRequest(BaseModel):
    conversation_id: uuid.UUID
    message: str = Field(..., min_length=1, max_length=5000)

class OnboardingMessageResponse(BaseModel):
    ai_message: str
    extracted_data: Dict[str, Any] = {}
    is_complete: bool = False
    summary: Optional[Dict[str, Any]] = None

class OnboardingConfirmRequest(BaseModel):
    conversation_id: uuid.UUID

class CandidateProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    education: List[Dict[str, Any]]
    past_roles: List[Dict[str, Any]]
    projects: List[Dict[str, Any]]
    skills: Dict[str, Any]
    resume_url: Optional[str]
    layoff_proof_url: Optional[str]
    layoff_verified: bool
    interview_ready: bool
    overall_score: Optional[float]
    agent_type: Optional[str]
    layoff_reason: Optional[str] = None
    desired_role: Optional[str] = None
    mobile_number: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    profession: Optional[str] = None
    last_company: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    # Enriched fields
    name: str = ""
    email: str = ""


# ---------- Recruiter Onboarding ----------

class RecruiterOnboarding(BaseModel):
    company_name: str = Field(..., min_length=2, max_length=200)
    company_website: Optional[str] = None
    job_title: Optional[str] = None

class RecruiterProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    company_name: str
    company_website: Optional[str]
    company_verified: bool
    job_title: Optional[str]
    created_at: datetime

    # Enriched
    name: str = ""
    email: str = ""


# ---------- Interview ----------

class InterviewStartRequest(BaseModel):
    type: InterviewType = InterviewType.generalist
    session_id: Optional[uuid.UUID] = None

class InterviewQuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    question_text: str
    answer_text: Optional[str]
    order: int
    ai_score: Optional[Dict[str, Any]]
    evaluated_at: Optional[datetime]
    created_at: datetime

class InterviewSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    candidate_id: uuid.UUID
    recruiter_id: Optional[uuid.UUID]
    type: str
    status: str
    transcript: List[Dict[str, Any]]
    scores: Optional[Dict[str, float]]
    strengths: Optional[List[str]]
    weaknesses: Optional[List[str]]
    created_at: datetime
    completed_at: Optional[datetime]

    questions: List[InterviewQuestionOut] = []
    candidate_name: str = ""

class AnswerSubmitRequest(BaseModel):
    question_id: uuid.UUID
    answer_text: str = Field(..., min_length=10, max_length=5000)

class ScorecardOut(BaseModel):
    session_id: uuid.UUID
    type: str = "generalist"
    overall_score: float
    max_score: float = 20.0
    scores: Dict[str, float]
    strengths: List[str]
    weaknesses: List[str]
    suggested_improvements: List[str]
    recommended_role_fit: Optional[str]
    transcript: List[Dict[str, Any]]
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


# ---------- Job Campaign ----------

class JobCampaignCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    agent_domain: str = Field(..., min_length=2, max_length=100)
    agent_persona: str = Field(..., min_length=2, max_length=100)
    custom_instructions: Optional[str] = None
    focus_skills: List[str] = []

class JobCampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    recruiter_id: uuid.UUID
    title: str
    agent_domain: str
    agent_persona: str
    custom_instructions: Optional[str]
    focus_skills: List[str]
    created_at: datetime

class JobCampaignListOut(BaseModel):
    items: List[JobCampaignOut]
    total: int


# ---------- Shortlist ----------

class ShortlistCreateRequest(BaseModel):
    candidate_id: uuid.UUID
    notes: Optional[str] = None

class ShortlistUpdateRequest(BaseModel):
    status: Optional[ShortlistStatus] = None
    notes: Optional[str] = None

class ShortlistOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    recruiter_id: uuid.UUID
    candidate_id: uuid.UUID
    status: str
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    # Enriched
    candidate_name: str = ""
    candidate_score: Optional[float] = None
    candidate_skills: Dict[str, Any] = {}


# ---------- Coding Problem ----------

class CodingProblemCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=300)
    description: str
    difficulty: CodingDifficulty = CodingDifficulty.medium
    starter_code: Dict[str, str] = {}
    test_cases: List[Dict[str, Any]] = []
    expected_topics: List[str] = []

class CodingProblemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str
    difficulty: str
    starter_code: Dict[str, str]
    test_cases: List[Dict[str, Any]]
    expected_topics: List[str]

class CodingSubmissionRequest(BaseModel):
    problem_id: uuid.UUID
    code: str = Field(..., min_length=1)
    language: str
    explanation: Optional[str] = None

class CodingSubmissionOut(BaseModel):
    id: uuid.UUID
    problem_id: uuid.UUID
    code: str
    language: str
    explanation: Optional[str]
    ai_score: Optional[Dict[str, float]]
    ai_feedback: Optional[str]
    submitted_at: datetime


# ---------- Agent ----------

class AgentMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)

class AgentConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    candidate_id: uuid.UUID
    agent_type: str
    messages: List[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime

class UpskillingRecommendation(BaseModel):
    title: str
    description: str
    resource_url: Optional[str] = None
    priority: str = "medium"  # low, medium, high


# ---------- Job Posting ----------

class JobPostingCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=300)
    description: str
    required_skills: List[str] = []
    experience_level: Optional[str] = None
    location: Optional[str] = None
    salary_range: Optional[str] = None

class JobPostingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    recruiter_id: uuid.UUID
    title: str
    description: str
    required_skills: List[str]
    experience_level: Optional[str]
    location: Optional[str]
    salary_range: Optional[str]
    status: str
    created_at: datetime
    updated_at: datetime

    # Enriched
    recruiter_company: str = ""


# ---------- Message ----------

class MessageCreate(BaseModel):
    receiver_id: uuid.UUID
    content: str = Field(..., min_length=1, max_length=3000)

class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    sender_id: uuid.UUID
    receiver_id: uuid.UUID
    content: str
    read_at: Optional[datetime]
    created_at: datetime

    sender_name: str = ""


# ---------- List / Pagination ----------

class CandidateListOut(BaseModel):
    items: List[CandidateProfileOut]
    total: int

class InterviewListOut(BaseModel):
    items: List[InterviewSessionOut]
    total: int

class ShortlistListOut(BaseModel):
    items: List[ShortlistOut]
    total: int

class JobPostingListOut(BaseModel):
    items: List[JobPostingOut]
    total: int

class MessageListOut(BaseModel):
    items: List[MessageOut]
    has_more: bool
    next_cursor: Optional[str] = None


# ---------- Communities ----------

class CommunityCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=10, max_length=2000)
    skill_tags: List[str] = []

class CommunityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    description: str
    skill_tags: List[str]
    member_count: int
    created_at: datetime

    is_member: bool = False

class CommunityListOut(BaseModel):
    items: List[CommunityOut]
    total: int

class CommunityPostCreate(BaseModel):
    community_id: uuid.UUID
    content: str = Field(..., min_length=1, max_length=5000)
    media_urls: List[str] = []

class PostComment(BaseModel):
    user_id: str
    user_name: str
    content: str
    created_at: datetime

class CommunityPostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    community_id: uuid.UUID
    user_id: uuid.UUID
    content: str
    media_urls: List[str]
    likes_count: int
    comments_count: int
    comments: List[PostComment]
    created_at: datetime

    # Enriched
    user_name: str = ""
    user_profession: Optional[str] = None
    user_last_company: Optional[str] = None
    community_name: str = ""
    is_liked: bool = False

class CommunityPostListOut(BaseModel):
    items: List[CommunityPostOut]
    total: int

class FeedOut(BaseModel):
    items: List[CommunityPostOut]
    total: int
