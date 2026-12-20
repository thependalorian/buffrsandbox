-- 0237_workspace_sandbox_id.sql
-- Work order (DEC-35 / W19) section 10.1: a workspace is attached to a sandbox
-- (experiment). The backend derives tenant/org from the session; sandbox_id is
-- the only client-supplied selector and is validated server-side.

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS sandbox_id VARCHAR(128);

CREATE INDEX IF NOT EXISTS idx_workspaces_sandbox
  ON workspaces (org_id, sandbox_id) WHERE deleted_at IS NULL AND sandbox_id IS NOT NULL;