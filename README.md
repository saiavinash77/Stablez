# Layoff Rescue Platform

AI-driven hiring platform for laid-off professionals. Built on FastAPI + Next.js + PostgreSQL. Ready for Insforge deployment.

## What Was Built

### Backend (FastAPI)
| File | Purpose |
|------|---------|
| `app/main.py` | FastAPI app entry with all routers mounted |
| `app/core/config.py` | Settings from environment variables |
| `app/core/deps.py` | JWT auth + role-based access control |
| `app/db/session.py` | SQLAlchemy engine + session factory |
| `app/models/interview_system.py` | 10 ORM models (User, Candidate, Recruiter, Interview, etc.) |
| `app/schemas/interview_system.py` | Pydantic request/response schemas |
| `app/services/ai_interview.py` | **AI Interview Engine** â€” NVIDIA NIM prompts for question generation, scoring, summary, coding eval, agent chat |
| `app/routers/auth.py` | Register, login, JWT token generation |
| `app/routers/candidates.py` | Onboarding, profile, dashboard |
| `app/routers/interviews.py` | Start interview, submit answer, scorecard, recruiter invite |
| `app/routers/recruiters.py` | Search, shortlist, analytics, job postings |
| `app/routers/agents.py` | AI career coach chat + upskilling recommendations |
| `app/routers/jobs.py` | Public job listings + recruiter CRUD |
| `migrations/002_interview_system_schema.sql` | Full PostgreSQL schema with indexes, triggers, enums |

### Frontend (Next.js 14 + Tailwind)
| File | Purpose |
|------|---------|
| `app/page.tsx` | Landing page with hero + how it works |
| `app/register/page.tsx` | Account creation (candidate or recruiter) |
| `app/login/page.tsx` | Login with JWT storage |
| `app/candidate/onboarding/page.tsx` | 5-step multi-form onboarding |
| `app/candidate/dashboard/page.tsx` | Stats, interview history, quick actions |
| `app/interview/[sessionId]/page.tsx` | **Live AI Interview** â€” question display, answer input, progress bar |
| `app/scorecard/[sessionId]/page.tsx` | Scorecard with radar chart, strengths/weaknesses, transcript |
| `app/recruiter/onboarding/page.tsx` | Recruiter company profile |
| `app/recruiter/dashboard/page.tsx` | Search, shortlist, analytics, send interview invites |
| `lib/api.ts` | Typed API client for all backend endpoints |

## How to Run Locally

### 1. Database
```bash
# Create PostgreSQL database
createdb layoff_rescue

# Run migration
psql -d layoff_rescue -f backend/migrations/002_interview_system_schema.sql
```

### 2. Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Copy .env and fill in your values
cp ../.env.example .env

# Run
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

## What I Need From You (End of Day)

1. **Database URL** â€” Your Insforge PostgreSQL connection string (or local DB URL)
2. **NVIDIA NIM API Key** â€” Your NVIDIA API key, or an Insforge-routed NIM gateway key if configured
3. **Storage Credentials** â€” Insforge Storage or AWS S3 credentials for resume uploads
4. **Domain** â€” What domain will you deploy on? (for CORS and auth callbacks)
5. **Team Assignment** â€” Which friend handles backend vs frontend vs DevOps?

## Next Steps (To Build Tomorrow)

- [ ] File upload integration (presigned URLs for resume/layoff proof)
- [ ] Email notifications (Resend API for interview invites)
- [ ] Monaco Editor integration for coding interviews
- [ ] Judge0 API for code execution (optional for MVP)
- [ ] Community feed (Phase 4)
- [ ] Payment integration (Stripe â€” Phase 5)

## Architecture Summary

```
Candidate â†’ Onboarding â†’ AI Interview â†’ Scorecard â†’ Agent Chat â†’ Recruiter Shortlist â†’ Job Offer

Stack: FastAPI + SQLAlchemy + PostgreSQL + Next.js + Tailwind + NVIDIA NIM
Auth: JWT tokens (can swap to Insforge Auth with same interface)
Storage: Presigned URL pattern (S3 or Insforge Storage)
AI: Centralized prompt engineering in app/services/ai_interview.py
```

