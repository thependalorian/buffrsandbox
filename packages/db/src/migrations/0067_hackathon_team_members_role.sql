-- 0067_hackathon_team_members_role.sql
-- Real bug found in schema reconciliation (docs/hackathon-service-design.md,
-- 2026-09-01): hackathon_team_members (0014_hackathon_team_members.sql) was
-- never given a `role` column, but hackathon-team-service's createTeam,
-- listMembers, and transferCaptain all read/write/filter on one
-- (`INSERT ... role) VALUES (..., 'captain')`, `SELECT role ...`,
-- `WHERE role = 'captain'`) — the same class of bug 0065 fixed for
-- hackathon_teams.metadata. Every one of those queries would fail with
-- "column role does not exist" against the real, applied schema.

ALTER TABLE hackathon_team_members ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'member';
