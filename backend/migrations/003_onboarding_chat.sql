-- Migration 003: Onboarding Chat
-- Adds new columns to candidate_profiles and creates onboarding_conversations table

-- New columns on candidate_profiles
ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS layoff_reason TEXT;
ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS desired_role VARCHAR(300);
ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS linkedin_url VARCHAR(500);
ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS github_url VARCHAR(500);
ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS portfolio_url VARCHAR(500);
ALTER TABLE candidate_profiles ADD COLUMN IF NOT EXISTS onboarding_context JSONB;

-- Onboarding conversations table
CREATE TABLE IF NOT EXISTS onboarding_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    messages JSONB NOT NULL DEFAULT '[]'::jsonb,
    extracted_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_complete BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_onboarding_conversations_candidate_id 
    ON onboarding_conversations(candidate_id);
