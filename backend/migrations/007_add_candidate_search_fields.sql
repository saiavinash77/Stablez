-- Add new fields for improved candidate search
ALTER TABLE candidate_profiles 
ADD COLUMN career_start_date TIMESTAMP,
ADD COLUMN project_experience_text TEXT;

-- Optional: Create a GIN index for full-text search later (for PostgreSQL)
-- CREATE INDEX idx_candidate_profiles_fts ON candidate_profiles USING GIN (to_tsvector('english', coalesce(skills::text, '') || ' ' || coalesce(project_experience_text, '')));
