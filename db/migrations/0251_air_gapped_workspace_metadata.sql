-- Air-gapped workspace metadata fields.
-- Sandbox only: synthetic data, no connection to real workspaces.
-- Rollback: drop the columns added here.

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS air_gapped BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS egress_policy_code VARCHAR(64);

COMMENT ON COLUMN workspaces.air_gapped IS 'True when workspace egress is denied by default.';
COMMENT ON COLUMN workspaces.egress_policy_code IS 'Code from type_definition domain workspace_egress_policy describing the egress policy.';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0251:workspace_egress_policy:DEFAULT_DENY')::uuid, 'workspace_egress_policy', 'DEFAULT_DENY', 'Default deny', 1, true, '{}'::jsonb),
    (md5('0251:workspace_egress_policy:ALLOW_LIST')::uuid, 'workspace_egress_policy', 'ALLOW_LIST', 'Allow list', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
