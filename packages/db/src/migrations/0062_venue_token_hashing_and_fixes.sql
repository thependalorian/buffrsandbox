-- 0062_venue_token_hashing_and_fixes.sql
-- Fixes a real bug found in review: hackathon_venue_tokens stored a JWT-*shaped*
-- payload that was never actually signed (no jsonwebtoken usage anywhere in this
-- codebase — every other credential here, sessions.token_hash and api_keys.key_hash,
-- is an opaque random token hashed server-side). Venue tokens now follow that same
-- established pattern instead of a fake unsigned JWT: the raw token is returned once
-- and only its hash is stored, verified the same way identity-service verifies a
-- session token.

ALTER TABLE hackathon_venue_tokens ADD COLUMN IF NOT EXISTS token_hash VARCHAR(128);
CREATE INDEX IF NOT EXISTS idx_hackathon_venue_tokens_hash ON hackathon_venue_tokens (token_hash) WHERE deleted_at IS NULL;

-- GET /teams/:teamId in hackathon-team-service selected only id/name/metadata/created_at
-- — the frontend team-dashboard flow needs event_id to link back to the event and
-- org_id for tenancy-scoped follow-up calls, both of which already exist on the row.
-- No column change needed here, just noting why the service query changes alongside
-- this migration (see apps/hackathon-team-service/src/main.ts).
