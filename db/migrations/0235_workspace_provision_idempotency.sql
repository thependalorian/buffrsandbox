-- 0235_workspace_provision_idempotency.sql
-- Idempotency for workspace provisioning (work order DEC-35 / W19 section 10.3).
-- A repeated POST /workspaces with the same idempotency_key returns the
-- existing workspace instead of creating a duplicate. The key is scoped per
-- organisation so two tenants can never collide.

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

CREATE UNIQUE INDEX IF NOT EXISTS uq_workspaces_org_idempotency
  ON workspaces (org_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL AND deleted_at IS NULL;