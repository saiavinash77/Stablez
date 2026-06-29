const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type ApiRecord = Record<string, any>;
type AuthResponse = { access_token: string; user_id: string; role: string };
type ListResponse<T = ApiRecord> = { items: T[]; total: number };
type InterviewSession = ApiRecord & {
  id: string;
  type: string;
  status: string;
  questions?: ApiRecord[];
};
type Scorecard = ApiRecord & {
  overall_score: number;
  max_score: number;
  scores?: ApiRecord;
  strengths?: string[];
  weaknesses?: string[];
  suggested_improvements?: string[];
  recommended_role_fit?: string;
  transcript?: ApiRecord[];
};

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
    const res = await fetch(`${API_BASE}/api/auth/register?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}&name=${encodeURIComponent(name)}&role=${role}`, {
      method: "POST",
    });
    return handle<AuthResponse>(res);
  },
  login: async (email: string, password: string) => {
    const res = await fetch(`${API_BASE}/api/auth/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`, {
      method: "POST",
    });
    return handle<AuthResponse>(res);
  },
  me: async () => {
    const res = await fetch(`${API_BASE}/api/auth/me`, { headers: await authHeaders() });
    return handle<{ id: string; email: string; name: string; role: string }>(res);
  },

  // Candidate Onboarding
  onboarding: async (payload: any) => {
    const res = await fetch(`${API_BASE}/api/candidates/onboarding`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(payload),
    });
    return handle<ApiRecord>(res);
  },
  getProfile: async () => {
    const res = await fetch(`${API_BASE}/api/candidates/me`, { headers: await authHeaders() });
    return handle<ApiRecord>(res);
  },
  updateProfile: async (payload: any) => {
    const res = await fetch(`${API_BASE}/api/candidates/me`, {
      method: "PUT",
      headers: await authHeaders(),
      body: JSON.stringify(payload),
    });
    return handle<ApiRecord>(res);
  },
  getDashboard: async () => {
    const res = await fetch(`${API_BASE}/api/candidates/dashboard`, { headers: await authHeaders() });
    return handle<ApiRecord>(res);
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
    return handle<{ bucket: string; key: string; url: string; size: number; mime_type: string }>(res);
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
  listInterviews: async () => {
    const res = await fetch(`${API_BASE}/api/interviews`, { headers: await authHeaders() });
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
    return handle<ApiRecord>(res);
  },
  searchCandidates: async (params?: { skills?: string; min_score?: number }) => {
    const qs = new URLSearchParams();
    if (params?.skills) qs.set("skills", params.skills);
    if (params?.min_score) qs.set("min_score", String(params.min_score));
    const res = await fetch(`${API_BASE}/api/recruiters/candidates?${qs}`, { headers: await authHeaders() });
    return handle<ListResponse<ApiRecord>>(res);
  },
  getCandidate: async (id: string) => {
    const res = await fetch(`${API_BASE}/api/recruiters/candidates/${id}`, { headers: await authHeaders() });
    return handle<ApiRecord>(res);
  },
  addToShortlist: async (candidateId: string, notes?: string) => {
    const res = await fetch(`${API_BASE}/api/recruiters/shortlist`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ candidate_id: candidateId, notes }),
    });
    return handle<ApiRecord>(res);
  },
  getShortlist: async () => {
    const res = await fetch(`${API_BASE}/api/recruiters/shortlist`, { headers: await authHeaders() });
    return handle<ListResponse<ApiRecord>>(res);
  },
  getAnalytics: async () => {
    const res = await fetch(`${API_BASE}/api/recruiters/analytics`, { headers: await authHeaders() });
    return handle<ApiRecord>(res);
  },
  sendInvite: async (candidateId: string, type: string = "second_round") => {
    const res = await fetch(`${API_BASE}/api/interviews/invite/${candidateId}?interview_type=${type}`, {
      method: "POST",
      headers: await authHeaders(),
    });
    return handle<InterviewSession>(res);
  },

  // Agent
  getAgentConversation: async () => {
    const res = await fetch(`${API_BASE}/api/agents/conversation`, { headers: await authHeaders() });
    return handle<ApiRecord>(res);
  },
  sendAgentMessage: async (message: string) => {
    const res = await fetch(`${API_BASE}/api/agents/message`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify({ message }),
    });
    return handle<ApiRecord>(res);
  },
  getRecommendations: async () => {
    const res = await fetch(`${API_BASE}/api/agents/recommendations`, { headers: await authHeaders() });
    return handle<ApiRecord>(res);
  },

  // Jobs
  listJobs: async () => {
    const res = await fetch(`${API_BASE}/api/jobs`);
    return handle<ListResponse<ApiRecord>>(res);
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
