-- 0018_identity_auth.sql
-- Real session-token auth against the already-designed permission model
-- (users.password_hash existed from 0002_organizations.sql but nothing issued or
-- verified a credential against it). Not a new permission model — org_id,
-- organization_members, roles were already designed; this implements authentication
-- against that existing design, closing docs/open-questions.md A1-A9.
-- No status_log: sessions are a credential record, not a stateful business entity —
-- same precedent as oauth_access_tokens (0006_open_banking.sql), which also has no
-- status_log, just revoked_at.

CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id),
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id) WHERE revoked_at IS NULL;
