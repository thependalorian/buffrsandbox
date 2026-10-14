-- 0074_workspace_compute_and_org_export.sql
-- Real per-workspace compute bookkeeping (container_id/host_port) + org export audit trail.

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS container_id VARCHAR(128);
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS host_port INTEGER;

CREATE TABLE IF NOT EXISTS org_export_artifacts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    requested_by_user_id VARCHAR(36),
    content_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_export_artifacts_org
    ON org_export_artifacts (org_id, created_at DESC);
