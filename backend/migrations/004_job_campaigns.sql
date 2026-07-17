-- Migration: Add Job Campaigns and link to Interview Sessions

CREATE TABLE job_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recruiter_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    agent_domain VARCHAR(100) NOT NULL,
    agent_persona VARCHAR(100) NOT NULL,
    custom_instructions TEXT,
    focus_skills JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- Index for fast lookup of recruiter's campaigns
CREATE INDEX ix_job_campaigns_recruiter_id ON job_campaigns(recruiter_id);

-- Link interview sessions to campaigns
ALTER TABLE interview_sessions ADD COLUMN campaign_id UUID REFERENCES job_campaigns(id) ON DELETE SET NULL;

-- Index for fast lookup of campaign sessions
CREATE INDEX ix_interview_sessions_campaign_id ON interview_sessions(campaign_id);
