-- Interview System Migration
-- Add these tables to your existing PostgreSQL database (Insforge or existing).
-- Run after the existing communities schema is in place.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------- ENUMS ----------
CREATE TYPE user_role AS ENUM ('candidate', 'recruiter', 'admin');
CREATE TYPE interview_type AS ENUM ('generalist', 'coding', 'system_design', 'behavioral', 'second_round');
CREATE TYPE interview_status AS ENUM ('pending', 'in_progress', 'completed', 'rejected');
CREATE TYPE shortlist_status AS ENUM ('shortlisted', 'interview_sent', 'accepted', 'rejected');
CREATE TYPE agent_type AS ENUM ('career_coach', 'tech_mentor', 'interview_prep');
CREATE TYPE coding_difficulty AS ENUM ('easy', 'medium', 'hard');

-- ---------- USERS (if not already exists) ----------
-- If your existing app already has a users table, skip this and adjust FKs below.
-- Otherwise, create it here:
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    name            VARCHAR(255) NOT NULL,
    role            user_role NOT NULL DEFAULT 'candidate',
    password_hash   VARCHAR(255),
    email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_users_email ON users(email);

-- ---------- CANDIDATE PROFILES ----------
CREATE TABLE IF NOT EXISTS candidate_profiles (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Parsed from resume / onboarding
    education           JSONB NOT NULL DEFAULT '[]',
    past_roles          JSONB NOT NULL DEFAULT '[]',
    projects            JSONB NOT NULL DEFAULT '[]',
    skills              JSONB NOT NULL DEFAULT '{"strong": [], "mid": [], "weak": []}',
    
    -- Files
    resume_url          VARCHAR(500),
    layoff_proof_url    VARCHAR(500),
    layoff_verified     BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Interview readiness
    interview_ready     BOOLEAN NOT NULL DEFAULT FALSE,
    overall_score       NUMERIC(4, 2),  -- e.g., 17.50 out of 20
    
    -- Agent assignment
    agent_type          agent_type,
    
    -- Timestamps
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_candidate_profiles_user ON candidate_profiles(user_id);
CREATE INDEX IF NOT EXISTS ix_candidate_profiles_overall_score ON candidate_profiles(overall_score) WHERE overall_score IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_candidate_profiles_layoff_verified ON candidate_profiles(layoff_verified) WHERE layoff_verified = TRUE;

-- ---------- RECRUITER PROFILES ----------
CREATE TABLE IF NOT EXISTS recruiter_profiles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_name    VARCHAR(200) NOT NULL,
    company_website VARCHAR(300),
    company_verified BOOLEAN NOT NULL DEFAULT FALSE,
    job_title       VARCHAR(200),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_recruiter_profiles_user ON recruiter_profiles(user_id);

-- ---------- INTERVIEW SESSIONS ----------
CREATE TABLE IF NOT EXISTS interview_sessions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id    UUID NOT NULL REFERENCES users(id),
    recruiter_id    UUID REFERENCES users(id),  -- NULL if self-initiated
    type            interview_type NOT NULL DEFAULT 'generalist',
    status          interview_status NOT NULL DEFAULT 'pending',
    
    -- Transcript stored as JSON array
    transcript      JSONB NOT NULL DEFAULT '[]',
    
    -- Scores (JSON allows flexible dimensions)
    scores          JSONB,  -- e.g., {"accuracy": 4.5, "clarity": 4.0, "problem_solving": 3.5, "overall": 12.0}
    strengths       TEXT[],
    weaknesses      TEXT[],
    
    -- Timestamps
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_interview_sessions_candidate ON interview_sessions(candidate_id);
CREATE INDEX IF NOT EXISTS ix_interview_sessions_recruiter ON interview_sessions(recruiter_id) WHERE recruiter_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_interview_sessions_status ON interview_sessions(status);

-- ---------- INTERVIEW QUESTIONS (individual Q&A) ----------
CREATE TABLE IF NOT EXISTS interview_questions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id      UUID NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
    question_text   TEXT NOT NULL,
    answer_text     TEXT,
    "order"         INTEGER NOT NULL DEFAULT 1,
    expected_topics TEXT[],
    ai_score        JSONB,  -- e.g., {"accuracy": 4, "clarity": 3, "problem_solving": 5}
    evaluated_at    TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_interview_questions_session ON interview_questions(session_id);

-- ---------- SHORTLISTS ----------
CREATE TABLE IF NOT EXISTS shortlists (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recruiter_id    UUID NOT NULL REFERENCES users(id),
    candidate_id    UUID NOT NULL REFERENCES users(id),
    status          shortlist_status NOT NULL DEFAULT 'shortlisted',
    notes           TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (recruiter_id, candidate_id)
);

CREATE INDEX IF NOT EXISTS ix_shortlists_recruiter ON shortlists(recruiter_id);
CREATE INDEX IF NOT EXISTS ix_shortlists_candidate ON shortlists(candidate_id);

-- ---------- AGENT CONVERSATIONS ----------
CREATE TABLE IF NOT EXISTS agent_conversations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id    UUID NOT NULL REFERENCES users(id),
    agent_type      agent_type NOT NULL DEFAULT 'career_coach',
    messages        JSONB NOT NULL DEFAULT '[]',
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_agent_conversations_candidate ON agent_conversations(candidate_id);

-- ---------- JOB POSTINGS ----------
CREATE TABLE IF NOT EXISTS job_postings (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recruiter_id    UUID NOT NULL REFERENCES users(id),
    title           VARCHAR(300) NOT NULL,
    description     TEXT NOT NULL,
    required_skills JSONB NOT NULL DEFAULT '[]',
    experience_level VARCHAR(50),  -- e.g., "entry", "mid", "senior"
    location        VARCHAR(200),
    salary_range    VARCHAR(100),
    status          VARCHAR(50) NOT NULL DEFAULT 'open',
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_job_postings_recruiter ON job_postings(recruiter_id);
CREATE INDEX IF NOT EXISTS ix_job_postings_status ON job_postings(status);

-- ---------- CODING PROBLEMS ----------
CREATE TABLE IF NOT EXISTS coding_problems (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title           VARCHAR(300) NOT NULL,
    description     TEXT NOT NULL,
    difficulty      coding_difficulty NOT NULL DEFAULT 'medium',
    starter_code    JSONB NOT NULL DEFAULT '{}',  -- {"javascript": "...", "python": "..."}
    test_cases      JSONB NOT NULL DEFAULT '[]',
    expected_topics TEXT[],
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ---------- MESSAGES (In-app messaging) ----------
CREATE TABLE IF NOT EXISTS messages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id       UUID NOT NULL REFERENCES users(id),
    receiver_id     UUID NOT NULL REFERENCES users(id),
    content         TEXT NOT NULL,
    read_at         TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS ix_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS ix_messages_conversation ON messages(sender_id, receiver_id, created_at DESC);

-- ---------- AUDIT LOG (for recruiter trust) ----------
CREATE TABLE IF NOT EXISTS audit_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id        UUID REFERENCES users(id),
    action          VARCHAR(100) NOT NULL,  -- e.g., "view_candidate", "shortlist", "send_interview"
    resource_type   VARCHAR(100) NOT NULL, -- e.g., "candidate", "interview"
    resource_id     UUID,
    metadata        JSONB,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS ix_audit_logs_created ON audit_logs(created_at DESC);

-- Trigger to update `updated_at` on all tables automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to tables that have updated_at
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_candidate_profiles_updated_at') THEN
        CREATE TRIGGER trg_candidate_profiles_updated_at BEFORE UPDATE ON candidate_profiles
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_recruiter_profiles_updated_at') THEN
        CREATE TRIGGER trg_recruiter_profiles_updated_at BEFORE UPDATE ON recruiter_profiles
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_shortlists_updated_at') THEN
        CREATE TRIGGER trg_shortlists_updated_at BEFORE UPDATE ON shortlists
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_job_postings_updated_at') THEN
        CREATE TRIGGER trg_job_postings_updated_at BEFORE UPDATE ON job_postings
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;
