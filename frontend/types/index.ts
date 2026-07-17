/**
 * TypeScript type definitions for Stablez API responses
 */

// Base types
export type UserRole = 'candidate' | 'recruiter' | 'admin';
export type InterviewType = 'generalist' | 'coding' | 'system_design' | 'behavioral' | 'second_round';
export type InterviewStatus = 'pending' | 'in_progress' | 'completed' | 'rejected';
export type ShortlistStatus = 'shortlisted' | 'interview_sent' | 'accepted' | 'rejected';
export type AgentType = 'career_coach' | 'tech_mentor' | 'interview_prep';

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  role: UserRole;
}

// Candidate Profile types
export interface CandidateProfile {
  id: string;
  user_id: string;
  education: Education[];
  past_roles: PastRole[];
  projects: Project[];
  skills: Skills;
  resume_url?: string;
  layoff_proof_url?: string;
  layoff_verified: boolean;
  interview_ready: boolean;
  overall_score?: number;
  agent_type?: AgentType;
  layoff_reason?: string;
  desired_role?: string;
  mobile_number?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  profession?: string;
  last_company?: string;
  onboarding_context?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Education {
  school: string;
  degree: string;
  year: number;
}

export interface PastRole {
  company: string;
  title: string;
  duration: string;
  description: string;
}

export interface Project {
  name: string;
  tech_stack: string[];
  description: string;
  link?: string;
}

export interface Skills {
  strong: string[];
  mid: string[];
  weak: string[];
}

// Recruiter Profile types
export interface RecruiterProfile {
  id: string;
  user_id: string;
  company_name: string;
  company_website?: string;
  company_verified: boolean;
  job_title?: string;
  created_at: string;
  updated_at: string;
}

// Interview types
export interface InterviewSession {
  id: string;
  candidate_id: string;
  recruiter_id?: string;
  campaign_id?: string;
  type: InterviewType;
  status: InterviewStatus;
  transcript: TranscriptMessage[];
  scores?: InterviewScores;
  strengths?: string[];
  weaknesses?: string[];
  created_at: string;
  completed_at?: string;
  questions?: InterviewQuestion[];
  candidate_name?: string;
}

export interface TranscriptMessage {
  role: 'user' | 'ai';
  message: string;
  timestamp: string;
}

export interface InterviewScores {
  accuracy: number;
  clarity: number;
  problem_solving: number;
  overall: number;
}

export interface InterviewQuestion {
  id: string;
  session_id: string;
  question_text: string;
  answer_text?: string;
  order: number;
  expected_topics?: string[];
  ai_score?: InterviewScores;
  evaluated_at?: string;
  created_at: string;
}

export interface Scorecard {
  overall_score: number;
  max_score: number;
  scores?: InterviewScores;
  strengths?: string[];
  weaknesses?: string[];
  suggested_improvements?: string[];
  recommended_role_fit?: string;
  transcript?: TranscriptMessage[];
}

// Community types
export type CommunityType = 'company' | 'profession' | 'tech_stack' | 'industry';

export interface Community {
  id: string;
  name: string;
  slug: string;
  description: string;
  skill_tags: string[];
  member_count: number;
  type?: CommunityType;
  associated_company?: string;
  associated_profession?: string;
  created_at: string;
  updated_at: string;
  is_member?: boolean;
}

export interface CommunityPost {
  id: string;
  community_id: string;
  user_id: string;
  user_name?: string;
  user_profession?: string;
  user_last_company?: string;
  content: string;
  media_urls: string[];
  likes: string[];
  likes_count: number;
  comments: Comment[];
  comments_count: number;
  created_at: string;
  updated_at: string;
  liked_by_user?: boolean;
  is_liked?: boolean;
}

export interface Comment {
  user_id: string;
  user_name?: string;
  content: string;
  created_at: string;
}

export interface CommunityMembership {
  id: string;
  community_id: string;
  user_id: string;
  role: 'member' | 'moderator' | 'admin';
  joined_at: string;
}

// Job Campaign types
export interface JobCampaign {
  id: string;
  recruiter_id: string;
  title: string;
  agent_domain: string;
  agent_persona: string;
  custom_instructions?: string;
  focus_skills: string[];
  created_at: string;
}

export interface JobPosting {
  id: string;
  recruiter_id: string;
  title: string;
  description: string;
  required_skills: string[];
  experience_level?: string;
  location?: string;
  salary_range?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

// Agent types
export interface AgentConversation {
  id: string;
  candidate_id: string;
  agent_type: AgentType;
  messages: AgentMessage[];
  created_at: string;
  updated_at: string;
}

export interface AgentMessage {
  role: 'user' | 'assistant' | 'agent' | 'candidate';
  content: string;
  timestamp: string;
}

export interface UpskillingRecommendation {
  title: string;
  description: string;
  resource_url: string;
  priority: 'high' | 'medium' | 'low';
}

// Message types
export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  read_at?: string;
  created_at: string;
  sender_name?: string;
  receiver_name?: string;
}

// Onboarding types
export interface OnboardingConversation {
  id: string;
  candidate_id: string;
  messages: TranscriptMessage[];
  extracted_data: Record<string, unknown>;
  is_complete: boolean;
  created_at: string;
  updated_at: string;
}

// Generic API response types
export interface ListResponse<T> {
  items: T[];
  total: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

// Analytics types
export interface RecruiterAnalytics {
  total_candidates_viewed: number;
  total_shortlisted: number;
  interviews_sent: number;
  interviews_completed: number;
  response_rate: number;
  average_score: number;
  top_skills: string[];
  recent_activity: ActivityItem[];
}

export interface ActivityItem {
  type: string;
  description: string;
  timestamp: string;
}

// Storage types
export interface StorageUpload {
  bucket: string;
  key: string;
  url: string;
  size: number;
  mime_type: string;
}

// Voice interview types
export interface VoiceInterviewResponse {
  session: InterviewSession;
  current_question_text: string;
  current_question_audio: string | null;
}

export interface VoiceAnswerResponse {
  session: InterviewSession;
  transcript_text: string;
  evaluation: InterviewScores;
  next_question_text: string | null;
  next_question_audio: string | null;
  is_complete: boolean;
  error?: string;
}
