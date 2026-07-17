# Work Log

## July 2, 2026

### Session Start
- Started backend server (FastAPI on port 8000)
- Started frontend server (Next.js on port 3000)
- Both servers running successfully

### Project Understanding
**Layoff Rescue Platform** - AI-driven hiring platform for laid-off professionals

**Architecture:**
- Backend: FastAPI + PostgreSQL + SQLAlchemy
- Frontend: Next.js 14 + Tailwind + shadcn/ui
- AI: NVIDIA NIM (LLaMA 3.1 8B) for interviews
- Voice: Deepgram (STT) + ElevenLabs (TTS)
- Storage: S3-compatible Storage for resumes/docs

**Key Features:**
1. **Candidate Portal**: Onboarding, AI interviews, profile, dashboard
2. **Recruiter Portal**: Browse candidates, shortlist, send interviews, job campaigns
3. **AI Interview System**: Adaptive questions, scoring (accuracy/clarity/problem-solving), transcripts
4. **Agent Chat**: Career coach, tech mentor, interview prep

**Data Models:**
- Users (candidate/recruiter/admin)
- CandidateProfile (skills, experience, layoff verification)
- InterviewSession (transcript, scores, status)
- JobCampaign (recruiter-created interview campaigns)
- Shortlist (recruiter-candidate matching)
- AgentConversation (chat history)

**API Routes:**
- /api/auth - Authentication
- /api/candidates - Candidate management
- /api/interviews - Interview sessions
- /api/recruiters - Recruiter operations
- /api/agents - AI agent chat
- /api/jobs - Job postings
- /api/storage - File uploads
- /api/onboarding - Candidate onboarding chat

---


### Bug Fixes Applied

**1. AI Demo Mode Fix (backend/app/services/ai_interview.py)**
- Fixed: AI_DEMO_MODE now properly returns fallback responses instead of raising RuntimeError
- Before: Demo mode would still fail if NVIDIA NIM API key was missing
- After: Demo mode gracefully falls back to predefined responses

**2. Interview Transcript Persistence (backend/app/routers/interviews.py)**
- Fixed: Added `flag_modified(session, "transcript")` after all transcript mutations
- SQLAlchemy now properly detects JSONB changes
- Applied to: `/answer` endpoint, `/start` endpoint, and next question generation

**3. Candidate Dashboard Score Handling (backend/app/routers/candidates.py)**
- Fixed: `latest_score` calculation now safely handles empty interviews list and None scores
- Before: Could throw KeyError when accessing `interviews[0].scores.get("overall", 0)`
- After: Iterates through interviews to find first valid score, returns None if none found

**4. Onboarding Conversation Resume (backend/app/routers/onboarding_chat.py)**
- Fixed: Now correctly returns the LAST AI message when resuming conversation
- Before: The reversed iteration with break was returning first AI message (oldest)
- After: Properly finds most recent AI message for natural conversation continuation

**5. Recruiter Analytics Response Rate (backend/app/routers/recruiters.py)**
- Fixed: Response rate now calculates `completed_interviews / interviews_sent * 100`
- Before: Was incorrectly calculating `interviews_sent / total_shortlists * 100`
- Added: `completed_interviews` count to analytics response

---


**6. Schema Duplicate Field Fix (backend/app/schemas/interview_system.py)**
- Fixed: Removed duplicate `mobile_number` field in `CandidateProfileOut`
- Before: Field appeared twice (lines 98 and 107), causing the second to override
- After: Single field definition, properly serialized

**7. Frontend Audio Memory Leak Fix (frontend/app/interview/[sessionId]/page.tsx)**
- Fixed: Added proper cleanup of audio resources on component unmount
- Added: `useEffect` cleanup that revokes object URLs and pauses audio
- Prevents memory leaks when navigating away from interview page

**8. Mobile Number Field Missing (frontend/app/candidate/profile/page.tsx)**
- Fixed: Added mobile_number to form state, load, save, and display
- Before: Field existed in backend but wasn't editable in frontend
- After: Users can now view and edit their mobile number

---
### Community Feature (Built by User)

**New Database Tables:**
- `communities` - Community name, slug, description, skill_tags, member_count
- `community_posts` - Posts with content, media_urls, likes, comments
- `community_memberships` - User memberships with roles (member/moderator/admin)

**Backend (new router):**
- `backend/app/routers/communities.py` - Full CRUD + join/leave + posts + feed
- Added models to `backend/app/models/interview_system.py`
- Added schemas to `backend/app/schemas/interview_system.py`
- Registered in `main.py`

**Frontend (new pages):**
- `/candidate/feed` - Personal feed with story composer
- `/candidate/communities` - Browse and search communities
- `/candidate/communities/[id]` - Community detail with posts
- Updated dashboard with links

**Migration created:**
- `backend/migrations/005_communities.sql` - Creates tables + default communities

---