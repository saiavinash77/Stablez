# Stablez

Stablez is a next-gen professional network and talent assessment platform for laid-off professionals, built on FastAPI, Next.js, and PostgreSQL. It combines community-focused networking with AI-powered onboarding, voice interviews, and automated performance analytics.

---

## 🌟 Core Features

### 1. Community-Focused Networking
- **Slack-like Communities**: Profession-based and company-based communities (e.g., "Frontend Developers", "Google Laid Off")
- **Automatic Community Assignment**: When candidates complete onboarding, they're automatically added to relevant communities
- **Real-time Posts & Comments**: Share updates, ask questions, and connect with peers
- **Community Discovery**: Browse and join communities based on skills, profession, or last company

### 2. Professional Profiles
- **Profession & Last Company**: Profiles highlight professional identity and last company
- **Conversational AI Onboarding**: AI-guided onboarding powered by **NVIDIA NIM** to gather experience, skills, profession, last company, and target roles
- **Dynamic Context Extraction**: Automatically structures and saves candidate profiles (education, experience, projects, skills)

### 3. Immersive Voice Interviews
- **Pulsing AI Orb**: A dynamic, animated audio waveform interface representing the AI interviewer
- **Voice-to-Voice Q&A**: Uses **Deepgram Nova-2** for real-time speech-to-text transcription and **ElevenLabs** for conversational text-to-speech audio synthesis

### 4. Active Proctoring
- **Tab & Focus Tracking**: Monitors browser tab switches and window blurs
- **Clipboard Protection**: Blocks pasting content to ensure authentic assessment
- **Webcam Integration**: Captures picture-in-picture video streams

### 5. Interactive Performance Scorecards
- **Metrics Visualization**: Renders scores for technical dimensions using a responsive **Recharts Radar Chart**
- **Calculated Metadata**: Displays session duration and question counters
- **Full Transcripts**: Time-marked conversational bubbles showing the verbatim dialogue

### 6. Recruiter Candidate Hub
- **Detailed Profiles**: Recruiter views displaying candidate experience, skills, profession, last company, and past performance
- **Pipeline Actions**: Ability to shortlist candidates or send interview invites
- **Job Campaigns**: Create and manage job campaigns with custom AI personas

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 14, React 18, Recharts, TailwindCSS
- **Backend**: FastAPI, SQLAlchemy ORM, PostgreSQL
- **AI & Voice Integration**:
  - **NVIDIA NIM** (Meta Llama-3.1-8b-instruct)
  - **Deepgram Nova-2 API**
  - **ElevenLabs TTS API**

---

## 🚀 Setup & Installation

### 1. Database Setup
```bash
# Create the PostgreSQL database
createdb stablez_db

# Apply base schemas
psql -d stablez_db -f backend/migrations/002_interview_system_schema.sql

# Apply onboarding and voice updates
psql -d stablez_db -f backend/migrations/003_onboarding_chat.sql
psql -d stablez_db -f backend/migrations/004_job_campaigns.sql
psql -d stablez_db -f backend/migrations/005_communities.sql

# Apply latest migration (adds profession/last company & community type)
psql -d stablez_db -f backend/migrations/006_add_profession_company_communities.sql
```

### 2. Environment Configuration
Create a `.env` file in the `backend/` directory:
```env
APP_NAME="Stablez"
DEBUG=true
DATABASE_URL="postgresql://username:password@localhost:5432/stablez_db"
SECRET_KEY="your-jwt-signing-secret"
ALGORITHM="HS256"

# NVIDIA NIM Settings
NVIDIA_NIM_API_KEY="your-nvidia-nim-key"
NVIDIA_NIM_MODEL="meta/llama-3.1-8b-instruct"
NVIDIA_NIM_BASE_URL="https://integrate.api.nvidia.com/v1"
AI_DEMO_MODE=false

# Headroom token-reduction proxy (optional)
HEADROOM_ENABLED=false
HEADROOM_PROXY_BASE_URL=http://127.0.0.1:8787
HEADROOM_API_KEY=
HEADROOM_MODEL=

# Deepgram & ElevenLabs API Settings
DEEPGRAM_API_KEY="your-deepgram-api-key"
ELEVENLABS_API_KEY="your-elevenlabs-api-key"
ELEVENLABS_VOICE_ID="21m00Tcm4TlvDq8ikWAM"
```

### 2.1 Headroom notes
- `HEADROOM_ENABLED=true` routes all backend AI calls through Headroom when available.
- This includes onboarding chat, interview question generation, answer evaluation, summary generation, and any live agent chat / interview session.
- In other words: the current live conversation flow also uses Headroom when enabled, so it can reduce token usage for what you are saying right now.
- If the Headroom proxy is unavailable, the system falls back to the configured NVIDIA NIM provider.

### 2.2 Headroom install & run
Install Headroom locally and start the proxy before running the backend:
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install "headroom-ai[all]"
headroom proxy --port 8787
```
Then set `HEADROOM_ENABLED=true` in `backend/.env`.

### 3. Running the Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows: use this line
# source venv/bin/activate  # macOS/Linux: use this line
pip install -r requirements.txt

uvicorn app.main:app --reload --port 8000
```

### 4. Running the Frontend
```bash
cd frontend
npm install --legacy-peer-deps  # use --legacy-peer-deps if needed
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## 📂 Project Structure
- `backend/`: FastAPI backend with API routes, models, and services
- `frontend/`: Next.js 14 frontend with React components, UI, and API client
- `everyide/TRAE/`: Summary of work done by TRAE agent
- `backend/migrations/`: SQL migration files for database schema changes