-- 0065_hackathon_teams_metadata.sql
-- Real bug found in live smoke testing: hackathon-team-service's POST
-- /events/:id/teams has always written description/skills_needed/
-- project_category/looking_for_members/max_members/join_code into
-- hackathon_teams.metadata, but 0008_hackathon.sql never added that column
-- (hackathon_events got one, hackathon_teams did not) — every team creation
-- call has been failing with "column metadata does not exist" since this
-- endpoint was written.

ALTER TABLE hackathon_teams ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;
