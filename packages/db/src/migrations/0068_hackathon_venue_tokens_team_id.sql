-- 0068_hackathon_venue_tokens_team_id.sql
-- Real team-room provisioning (2026-09-01, docs/hackathon-service-design.md
-- "Venue Sizing" section's own recommended direction, executed rather than
-- deferred). hackathon_venue_tokens needs to carry the caller's real team_id
-- (resolved server-side, never client-asserted) so venue-websocket-service
-- can derive a private, per-team room key (`team-room:{team_id}`) instead of
-- the previous 4 fixed, unlocked named rooms shared by anyone who walked in.

ALTER TABLE hackathon_venue_tokens ADD COLUMN IF NOT EXISTS team_id VARCHAR(36);
