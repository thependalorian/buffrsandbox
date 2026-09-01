-- 0061_identity_workspace_lifecycle_hardening.sql
-- Implements the user-directed decisions in docs/open-questions.md (2026-09-01 pass):
-- A2/A8 (M2M API keys), A9/N96 (audit auth_method), B13/V148/W151 (workspace idle
-- timeout with a distinct ABANDONED status), R119/R121 (case officer assignment +
-- SLA-pause on info request), V146/G59 (fault/breach notification templates).

-- A2/A8 — machine-to-machine credential type, separate from human sessions.
-- Key material itself is never stored — only its hash, same pattern as sessions.token_hash.
CREATE TABLE IF NOT EXISTS api_keys (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    label VARCHAR(200) NOT NULL,
    key_hash VARCHAR(128) NOT NULL,
    key_prefix VARCHAR(12) NOT NULL,
    created_by_user_id VARCHAR(36),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    last_used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_api_keys_hash UNIQUE (key_hash)
);

CREATE INDEX IF NOT EXISTS idx_api_keys_org
    ON api_keys (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS api_key_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    api_key_id VARCHAR(36) NOT NULL REFERENCES api_keys(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A9/N96 — which credential type authenticated this action. NULL means pre-auth
-- header-trust (SANDBOX_ALLOW_HEADER_TRUST), same honest default as everywhere else
-- in this sandbox — never backfilled for historical rows.
ALTER TABLE audit_events ADD COLUMN IF NOT EXISTS auth_method VARCHAR(32);

-- B13/V148/W151 — idle-timeout tracking + a distinct terminal status for
-- auto-expiry (ABANDONED) so it never reads as an operator- or regulator-initiated
-- SUSPENDED in the exit pack.
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS idle_timeout_minutes INT NOT NULL DEFAULT 60;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS idle_warned_at TIMESTAMPTZ;

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('c0000061-0001-4000-8000-000000000001', 'workspace_status', 'ABANDONED', 'Abandoned (idle timeout)', 5, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

-- R119/R121 — case officer assignment + SLA-clock pause while more info is requested.
ALTER TABLE sandbox_applications ADD COLUMN IF NOT EXISTS assigned_case_officer_user_id VARCHAR(36);
ALTER TABLE sandbox_applications ADD COLUMN IF NOT EXISTS info_requested_at TIMESTAMPTZ;

-- New notification templates for the push paths wired this pass.
INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('c0000061-0002-4000-8000-000000000001', 'notification_template', 'fault_injection_fired', 'Fault-injection scenario fired', 4, true),
    ('c0000061-0002-4000-8000-000000000002', 'notification_template', 'workspace_idle_warning', 'Workspace approaching idle timeout', 5, true),
    ('c0000061-0002-4000-8000-000000000003', 'notification_template', 'workspace_abandoned', 'Workspace auto-suspended (idle timeout)', 6, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;
