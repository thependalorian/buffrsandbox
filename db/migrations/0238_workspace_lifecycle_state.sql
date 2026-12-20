-- 0238_workspace_lifecycle_state.sql
-- Work order (DEC-35 / W19) section 10.3: persisted granular lifecycle state.
-- `status` remains the coarse projection (kept for backward-compatible readers);
-- `lifecycle_state` is the single source of truth for the state machine.

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS lifecycle_state VARCHAR(32) NOT NULL DEFAULT 'RUNNING';

-- Backfill from coarse status.
UPDATE workspaces SET lifecycle_state = CASE status
  WHEN 'PROVISIONING' THEN 'PROVISIONING'
  WHEN 'READY' THEN 'RUNNING'
  WHEN 'SUSPENDED' THEN 'STOPPING'
  WHEN 'ABANDONED' THEN 'EXPIRED'
  WHEN 'DESTROYED' THEN 'TERMINATED'
  ELSE 'RUNNING'
END
WHERE lifecycle_state = 'RUNNING' OR lifecycle_state IS NULL;

CREATE INDEX IF NOT EXISTS idx_workspaces_lifecycle_state
  ON workspaces (org_id, lifecycle_state) WHERE deleted_at IS NULL;