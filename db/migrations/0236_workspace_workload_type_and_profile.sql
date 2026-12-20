-- 0236_workspace_workload_type_and_profile.sql
-- Work order (DEC-35 / W19) section 10.1: a workspace records the business-level
-- workload it runs and the approved profile it was provisioned from. Defaults
-- keep existing rows valid (workspace + no profile).

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS workload_type VARCHAR(32) NOT NULL DEFAULT 'workspace';
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS profile_id VARCHAR(128);

CREATE INDEX IF NOT EXISTS idx_workspaces_workload_type
  ON workspaces (org_id, workload_type) WHERE deleted_at IS NULL;