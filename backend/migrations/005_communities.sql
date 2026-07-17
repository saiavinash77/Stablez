-- Migration 005: Communities Feature
-- Creates 3 new tables for community functionality

-- Communities table
CREATE TABLE IF NOT EXISTS communities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL UNIQUE,
    slug VARCHAR(200) NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    skill_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    member_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_communities_slug ON communities(slug);
CREATE INDEX IF NOT EXISTS ix_communities_skill_tags ON communities USING GIN(skill_tags);

-- Community Posts table
CREATE TABLE IF NOT EXISTS community_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    likes JSONB NOT NULL DEFAULT '[]'::jsonb,
    likes_count INTEGER NOT NULL DEFAULT 0,
    comments JSONB NOT NULL DEFAULT '[]'::jsonb,
    comments_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_community_posts_community_id ON community_posts(community_id);
CREATE INDEX IF NOT EXISTS ix_community_posts_user_id ON community_posts(user_id);
CREATE INDEX IF NOT EXISTS ix_community_posts_created_at ON community_posts(created_at DESC);

-- Community Memberships table
CREATE TABLE IF NOT EXISTS community_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'member',
    joined_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(community_id, user_id)
);

CREATE INDEX IF NOT EXISTS ix_community_memberships_community_id ON community_memberships(community_id);
CREATE INDEX IF NOT EXISTS ix_community_memberships_user_id ON community_memberships(user_id);

-- Insert some default communities
INSERT INTO communities (name, slug, description, skill_tags, member_count) VALUES
    ('Frontend Developers', 'frontend-devs', 'Connect with fellow frontend developers. Share projects, get feedback, and grow together.', '["react", "vue", "angular", "javascript", "typescript", "css", "html"]', 0),
    ('Backend Engineers', 'backend-engineers', 'Discuss backend architecture, APIs, databases, and server-side technologies.', '["nodejs", "python", "java", "golang", "rust", "postgresql", "mongodb"]', 0),
    ('System Design', 'system-design', 'Learn system design patterns, scalability, and architecture best practices.', '["system-design", "microservices", "distributed-systems", "aws", "docker", "kubernetes"]', 0),
    ('Data Science & ML', 'data-science-ml', 'Data science, machine learning, and AI enthusiasts unite!', '["python", "machine-learning", "deep-learning", "tensorflow", "pytorch", "data-analysis"]', 0),
    ('DevOps & Cloud', 'devops-cloud', 'CI/CD, cloud infrastructure, and deployment strategies.', '["devops", "aws", "gcp", "azure", "docker", "kubernetes", "terraform"]', 0),
    ('Career Transitions', 'career-transitions', 'Support for professionals transitioning to tech or between roles.', '["career", "interview-prep", "resume", "networking"]', 0),
    ('Startup Jobs', 'startup-jobs', 'Find opportunities at startups and growth-stage companies.', '["startup", "growth", "equity", "remote"]', 0),
    ('Remote Work', 'remote-work', 'Tips, tools, and opportunities for remote tech professionals.', '["remote", "async", "work-from-anywhere"]', 0)
ON CONFLICT (slug) DO NOTHING;