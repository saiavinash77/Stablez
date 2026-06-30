# Stablez

Stablez is a modern, high-velocity talent assessment and hiring platform built on FastAPI, Next.js, and PostgreSQL. It streamlines the recruitment lifecycle by replacing traditional application forms with interactive conversational onboarding, real-time voice-to-voice interviews, and automated performance analytics.

---

## 🌟 Core Features

### 1. Conversational AI Onboarding
- **Interactive Chat**: An AI-guided onboarding experience powered by **NVIDIA NIM** to gather candidate experience, skills, and target roles in a conversational manner.
- **Dynamic Context Extraction**: Automatically structures and saves candidate profiles including education, experience, and projects.

### 2. Immersive Voice Interviews
- **Pulsing AI Orb**: A dynamic, animated audio waveform interface representing the AI interviewer.
- **Voice-to-Voice Q&A**: Uses **Deepgram Nova-2** for real-time speech-to-text transcription and **ElevenLabs** for conversational text-to-speech audio synthesis.

### 3. Active Proctoring
- **Tab & Focus Tracking**: Monitors browser tab switches and window blurs.
- **Clipboard Protection**: Blocks pasting content to ensure authentic assessment.
- **Webcam Integration**: Captures picture-in-picture video streams.

### 4. Interactive Performance Scorecards
- **Metrics Visualization**: Renders scores for technical dimensions using a responsive **Recharts Radar Chart**.
- **Calculated Metadata**: Displays session duration and question counters.
- **Full Transcripts**: Time-marked conversational bubbles showing the verbatim dialogue.

### 5. Recruiter Candidate Hub
- **Detailed Profiles**: Recruiter views displaying candidate experience, skills, and past performance.
- **Pipeline Actions**: Ability to shortlist candidates or send interview invites.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 14, React 18, Recharts, TailwindCSS.
- **Backend**: FastAPI, SQLAlchemy ORM, PostgreSQL.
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

# Deepgram & ElevenLabs API Settings
DEEPGRAM_API_KEY="your-deepgram-api-key"
ELEVENLABS_API_KEY="your-elevenlabs-api-key"
ELEVENLABS_VOICE_ID="21m00Tcm4TlvDq8ikWAM"
```

### 3. Running the Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

uvicorn app.main:app --reload --port 8000
```

### 4. Running the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.
