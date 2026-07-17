-- 006: Add profession and last_company to candidate_profiles, add community_type
-- Run this after applying previous migrations

-- Add new columns to candidate_profiles
ALTER TABLE candidate_profiles
ADD COLUMN IF NOT EXISTS profession VARCHAR(200),
ADD COLUMN IF NOT EXISTS last_company VARCHAR(200);

-- Add indexes for new columns
CREATE INDEX IF NOT EXISTS ix_candidate_profiles_profession ON candidate_profiles (profession);
CREATE INDEX IF NOT EXISTS ix_candidate_profiles_last_company ON candidate_profiles (last_company);

-- Add community_type enum
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'community_type') THEN
        CREATE TYPE community_type AS ENUM ('company', 'profession', 'tech_stack', 'industry');
    END IF;
END$$;

-- Add new columns to communities
ALTER TABLE communities
ADD COLUMN IF NOT EXISTS type community_type NOT NULL DEFAULT 'profession',
ADD COLUMN IF NOT EXISTS associated_company VARCHAR(200),
ADD COLUMN IF NOT EXISTS associated_profession VARCHAR(200);

-- Add indexes for new community columns
CREATE INDEX IF NOT EXISTS ix_communities_type ON communities (type);
CREATE INDEX IF NOT EXISTS ix_communities_associated_company ON communities (associated_company);
CREATE INDEX IF NOT EXISTS ix_communities_associated_profession ON communities (associated_profession);