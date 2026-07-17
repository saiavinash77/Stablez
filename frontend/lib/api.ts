const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

import type {
  AuthResponse,
  ListResponse,
  InterviewSession,
  Scorecard,
  CandidateProfile,
  RecruiterProfile,
  Community,
  CommunityPost,
  JobCampaign,
  JobPosting,
  AgentConversation,
  Message,
  OnboardingConversation,
  VoiceInterviewResponse,
  VoiceAnswerResponse,
  StorageUpload,
  RecruiterAnalytics,
  UpskillingRecommendation,
} from "@/types";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

async function authHeaders(): Promise<HeadersInit> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function bearerHeaders(): Promise<HeadersInit> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

export const api = {
  // Auth
  register: async (email: string, password: string, name: string, role: string) => {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name, role }),
    });
    return handle<AuthResponse>(res);
  },
  login: async (email: string, password: string) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return handle<AuthResponse>(res);
  },
  me: async () => {
    const res = await fetch(`${API_BASE}/api/auth/me`, { headers: await authHeaders() });
    return handle<{ id: string; email: string; name: string; role: string }>(res);
  },

  // Candidate Onboarding
  onboarding: async (payload: Partial<CandidateProfile>) => {
    const res = await fetch(`${API_BASE}/api/candidates/onboarding`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(payload),
    });
    return handle<CandidateProfile>(res);
  },
  getProfile: async () => {
    const res = await fetch(`${API_BASE}/api/candidates/me`, { headers: await authHeaders() });
    return handle<CandidateProfile>(res);
  },
  updateProfile: async (payload: Partial<CandidateProfile>) => {
    const res = await fetch(`${API_BASE}/api/candidates/me`, {
      method: "PUT",
      headers: await authHeaders(),
      body: JSON.stringify(payload),
    });
    return handle<CandidateProfile>(res);
  },
  getDashboard: async () => {
    const res = await fetch(`${API_BASE}/api/candidates/dashboard`, { headers: await authHeaders() });
    return handle<{
      profile: CandidateProfile | null;
      interview_count: number;
      latest_score: number | null;
      interviews: any[];
    }>(res);
  },
  uploadDocument: async (file: File, kind: "resume" | "layoff_proof" | "document") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);
    const res = await fetch(`${API_BASE}/api/storage/upload`, {
      method: "POST",
      headers: await bearerHeaders(),
      body: formData,
    });
    return handle<StorageUpload>(res);
  },

  // Interviews
  startInterview: async (type: string = "generalist") => {
    const res = await fetch(`${API_BASE}/api/interviews/start`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ type }),
    });
    return handle<InterviewSession>(res);
  },
  getInterview: async (sessionId: string) => {
    const res = await fetch(`${API_BASE}/api/interviews/${sessionId}`, { headers: await authHeaders() });
    return handle<InterviewSession>(res);
  },
  submitAnswer: async (sessionId: string, questionId: string, answerText: string) => {
    const res = await fetch(`${API_BASE}/api/interviews/${sessionId}/answer`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ question_id: questionId, answer_text: answerText }),
    });
    return handle<InterviewSession>(res);
  },
  getScorecard: async (sessionId: string) => {
    const res = await fetch(`${API_BASE}/api/interviews/${sessionId}/scorecard`, { headers: await authHeaders() });
    return handle<Scorecard>(res);
  },
  listInterviews: async (candidateId?: string) => {
    const url = candidateId ? `${API_BASE}/api/interviews?candidate_id=${candidateId}` : `${API_BASE}/api/interviews`;
    const res = await fetch(url, { headers: await authHeaders() });
    return handle<ListResponse<InterviewSession>>(res);
  },

  // Recruiter
  createRecruiterProfile: async (companyName: string, companyWebsite?: string, jobTitle?: string) => {
    const qs = new URLSearchParams({ company_name: companyName });
    if (companyWebsite) qs.set("company_website", companyWebsite);
    if (jobTitle) qs.set("job_title", jobTitle);
    const res = await fetch(`${API_BASE}/api/recruiters/onboarding?${qs}`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<RecruiterProfile>(res);
  },
  searchCandidates: async (params?: {
    skills?: string;
    min_score?: number;
    max_score?: number;
    role?: string;
    experience_level?: string;
    layoff_recency?: string;
    desired_role?: string;
    sort_by?: string;
    sort_order?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.skills) qs.set("skills", params.skills);
    if (params?.min_score !== undefined) qs.set("min_score", String(params.min_score));
    if (params?.max_score !== undefined) qs.set("max_score", String(params.max_score));
    if (params?.role) qs.set("role", params.role);
    if (params?.experience_level) qs.set("experience_level", params.experience_level);
    if (params?.layoff_recency) qs.set("layoff_recency", params.layoff_recency);
    if (params?.desired_role) qs.set("desired_role", params.desired_role);
    if (params?.sort_by) qs.set("sort_by", params.sort_by);
    if (params?.sort_order) qs.set("sort_order", params.sort_order);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    const res = await fetch(`${API_BASE}/api/recruiters/candidates?${qs}`, { headers: await authHeaders() });
    return handle<ListResponse<CandidateProfile>>(res);
  },
  // In-app Messaging
  sendMessage: async (receiverId: string, content: string) => {
    const res = await fetch(`${API_BASE}/api/messages`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ receiver_id: receiverId, content }),
    });
    return handle<Message>(res);
  },
  getConversation: async (otherUserId: string, limit = 50, offset = 0) => {
    const res = await fetch(
      `${API_BASE}/api/messages/conversation/${otherUserId}?limit=${limit}&offset=${offset}`,
      { headers: await authHeaders() }
    );
    return handle<ListResponse<Message>>(res);
  },
  listConversations: async () => {
    const res = await fetch(`${API_BASE}/api/messages/conversations`, { headers: await authHeaders() });
    return handle<ListResponse<Message>>(res);
  },
  markAsRead: async (messageId: string) => {
    const res = await fetch(`${API_BASE}/api/messages/${messageId}/read`, {
      method: "PUT",
      headers: await authHeaders(),
    });
    return handle<Message>(res);
  },
  getUnreadCount: async () => {
    const res = await fetch(`${API_BASE}/api/messages/unread/count`, { headers: await authHeaders() });
    return handle<{ count: number }>(res);
  },

  getCandidate: async (id: string) => {
    const res = await fetch(`${API_BASE}/api/recruiters/candidates/${id}`, { headers: await authHeaders() });
    return handle<CandidateProfile>(res);
  },
  addToShortlist: async (candidateId: string, notes?: string) => {
    const res = await fetch(`${API_BASE}/api/recruiters/shortlist`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ candidate_id: candidateId, notes }),
    });
    return handle<CandidateProfile>(res);
  },
  getShortlist: async () => {
    const res = await fetch(`${API_BASE}/api/recruiters/shortlist`, { headers: await authHeaders() });
    return handle<ListResponse<CandidateProfile>>(res);
  },
  getAnalytics: async () => {
    const res = await fetch(`${API_BASE}/api/recruiters/analytics`, { headers: await authHeaders() });
    return handle<RecruiterAnalytics>(res);
  },
  sendInvite: async (candidateId: string, type: string = "second_round") => {
    const res = await fetch(`${API_BASE}/api/interviews/invite/${candidateId}?interview_type=${type}`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<InterviewSession>(res);
  },
  createCampaign: async (title: string, agentDomain: string, agentPersona: string, customInstructions?: string, focusSkills: string[] = []) => {
    const res = await fetch(`${API_BASE}/api/recruiters/campaigns`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({
        title,
        agent_domain: agentDomain,
        agent_persona: agentPersona,
        custom_instructions: customInstructions,
        focus_skills: focusSkills
      })
    });
    return handle<JobCampaign>(res);
  },
  listCampaigns: async () => {
    const res = await fetch(`${API_BASE}/api/recruiters/campaigns`, { headers: await authHeaders() });
    return handle<ListResponse<JobCampaign>>(res);
  },
  getCampaign: async (id: string) => {
    const res = await fetch(`${API_BASE}/api/recruiters/campaigns/${id}`, { headers: await authHeaders() });
    return handle<{
      campaign: JobCampaign;
      leaderboard: Array<{
        id: string;
        candidate_id: string;
        candidate_name: string;
        candidate_email: string;
        status: string;
        overall_score: number | null;
        created_at: string;
      }>;
    }>(res);
  },
  bulkInvite: async (campaignId: string, candidateIds: string[]) => {
    const res = await fetch(`${API_BASE}/api/recruiters/campaigns/${campaignId}/invite`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(candidateIds)
    });
    return handle<{ status: string; invited_count: number }>(res);
  },

  // Agent
  getAgentConversation: async () => {
    const res = await fetch(`${API_BASE}/api/agents/conversation`, { headers: await authHeaders() });
    return handle<AgentConversation>(res);
  },
  sendAgentMessage: async (message: string) => {
    const res = await fetch(`${API_BASE}/api/agents/message`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ message }),
    });
    return handle<AgentConversation>(res);
  },
  getRecommendations: async () => {
    const res = await fetch(`${API_BASE}/api/agents/recommendations`, { headers: await authHeaders() });
    return handle<{ recommendations: UpskillingRecommendation[]; weak_skills: string[] }>(res);
  },

  // Jobs
  listJobs: async () => {
    const res = await fetch(`${API_BASE}/api/jobs`);
    return handle<ListResponse<JobPosting>>(res);
  },

  // Onboarding Chat
  startOnboarding: async () => {
    const res = await fetch(`${API_BASE}/api/onboarding/start`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<{ conversation_id: string; ai_message: string }>(res);
  },
  sendOnboardingMessage: async (conversationId: string, message: string) => {
    const res = await fetch(`${API_BASE}/api/onboarding/message`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ conversation_id: conversationId, message }),
    });
    return handle<{
      ai_message: string;
      extracted_data: Record<string, unknown>;
      is_complete: boolean;
      summary?: Record<string, unknown>;
      topics_covered?: string[];
      topics_remaining?: string[];
    }>(res);
  },
  confirmOnboarding: async (conversationId: string) => {
    const res = await fetch(`${API_BASE}/api/onboarding/confirm`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ conversation_id: conversationId }),
    });
    return handle<{ status: string; message: string; profile_id: string }>(res);
  },

  // Voice Interview
  startVoiceInterview: async (type: string, sessionId?: string) => {
    const res = await fetch(`${API_BASE}/api/interviews/start-voice`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ type, session_id: sessionId }),
    });
    return handle<VoiceInterviewResponse>(res);
  },
  submitVoiceAnswer: async (sessionId: string, audioOrText: Blob | string) => {
    const formData = new FormData();
    if (typeof audioOrText === "string") {
      formData.append("text", audioOrText);
    } else {
      formData.append("audio", audioOrText, "answer.webm");
    }
    const token = localStorage.getItem("access_token");
    const res = await fetch(
      `${API_BASE}/api/interviews/${sessionId}/voice-answer`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      }
    );
    return handle<VoiceAnswerResponse>(res);
  },
  finishInterviewEarly: async (sessionId: string) => {
    const res = await fetch(`${API_BASE}/api/interviews/${sessionId}/finish`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<{ session: InterviewSession; is_complete: boolean }>(res);
  },
  getAIRecommendations: async (query: string) => {
    const res = await fetch(`${API_BASE}/api/recruiters/recommendations`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ query }),
    });
    return handle<any>(res);
  },
  // Communities
  listCommunities: async (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    const res = await fetch(`${API_BASE}/api/communities${qs}`, { headers: await authHeaders() });
    return handle<ListResponse<Community>>(res);
  },
  createCommunity: async (name: string, description: string, skillTags: string[] = []) => {
    const res = await fetch(`${API_BASE}/api/communities`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ name, description, skill_tags: skillTags }),
    });
    return handle<Community>(res);
  },
  getCommunity: async (id: string) => {
    const res = await fetch(`${API_BASE}/api/communities/${id}`, { headers: await authHeaders() });
    return handle<Community>(res);
  },
  joinCommunity: async (id: string) => {
    const res = await fetch(`${API_BASE}/api/communities/${id}/join`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<Community>(res);
  },
  leaveCommunity: async (id: string) => {
    const res = await fetch(`${API_BASE}/api/communities/${id}/leave`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<Community>(res);
  },
  listPosts: async (communityId: string, limit = 20, offset = 0) => {
    const res = await fetch(
      `${API_BASE}/api/communities/${communityId}/posts?limit=${limit}&offset=${offset}`,
      { headers: await authHeaders() }
    );
    return handle<ListResponse<CommunityPost>>(res);
  },
  createPost: async (communityId: string, content: string, mediaUrls: string[] = []) => {
    const res = await fetch(`${API_BASE}/api/communities/posts`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ community_id: communityId, content, media_urls: mediaUrls }),
    });
    return handle<CommunityPost>(res);
  },
  toggleLike: async (postId: string) => {
    const res = await fetch(`${API_BASE}/api/communities/posts/${postId}/like`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<CommunityPost>(res);
  },
  addComment: async (postId: string, content: string) => {
    const res = await fetch(
      `${API_BASE}/api/communities/posts/${postId}/comment?content=${encodeURIComponent(content)}`,
      { method: "POST", headers: await authHeaders() }
    );
    return handle<CommunityPost>(res);
  },
  getFeed: async (limit = 20, offset = 0) => {
    const res = await fetch(
      `${API_BASE}/api/communities/feed?limit=${limit}&offset=${offset}`,
      { headers: await authHeaders() }
    );
    return handle<ListResponse<CommunityPost>>(res);
  },
  suggestCommunities: async () => {
    const res = await fetch(`${API_BASE}/api/communities/suggest`, { headers: await authHeaders() });
    return handle<ListResponse<Community>>(res);
  },
};

export function logout() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("user_id");
  window.location.href = "/";
}

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem("access_token");
}

export function getUserRole(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("user_role");
}
