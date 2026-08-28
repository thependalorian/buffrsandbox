-- 0037_policy_evaluations.sql
-- B11 masterclass §§53, 65 — policy-as-code evaluation records (append-only decisions).
-- Owned by future policy-service (policy_*). type_definition holds policy catalogues;
-- evaluations persist decision evidence with policy_version.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0059-4000-8000-000000000001', 'policy_decision', 'ALLOW', 'Allow', 1, true, '{}'::jsonb),
    ('b0000001-0059-4000-8000-000000000002', 'policy_decision', 'CHALLENGE', 'Step-up / challenge', 2, true, '{}'::jsonb),
    ('b0000001-0059-4000-8000-000000000003', 'policy_decision', 'DENY', 'Deny', 3, true, '{}'::jsonb),
    ('b0000001-0059-4000-8000-000000000004', 'policy_decision', 'REVIEW', 'Manual review', 4, true, '{}'::jsonb),
    ('b0000001-0060-4000-8000-000000000001', 'policy_family', 'LIMITS', 'Transaction / wallet limits', 1, true, '{"masterclass":"§53"}'::jsonb),
    ('b0000001-0060-4000-8000-000000000002', 'policy_family', 'AUTHENTICATION', 'Authentication / SCA', 2, true, '{}'::jsonb),
    ('b0000001-0060-4000-8000-000000000003', 'policy_family', 'ROUTE_ELIGIBILITY', 'Route / rail eligibility', 3, true, '{}'::jsonb),
    ('b0000001-0060-4000-8000-000000000004', 'policy_family', 'RISK_THRESHOLD', 'Risk score thresholds', 4, true, '{}'::jsonb),
    ('b0000001-0060-4000-8000-000000000005', 'policy_family', 'NOTIFICATION', 'Notification templates / triggers', 5, true, '{}'::jsonb),
    ('b0000001-0061-4000-8000-000000000001', 'policy_definition_status', 'DRAFT', 'Draft', 1, true, '{}'::jsonb),
    ('b0000001-0061-4000-8000-000000000002', 'policy_definition_status', 'ACTIVE', 'Active', 2, true, '{}'::jsonb),
    ('b0000001-0061-4000-8000-000000000003', 'policy_definition_status', 'RETIRED', 'Retired', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS policy_definitions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    policy_name VARCHAR(128) NOT NULL,
    policy_version VARCHAR(64) NOT NULL,
    family_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_policy_definitions_org_name_ver UNIQUE (org_id, policy_name, policy_version)
);
CREATE INDEX IF NOT EXISTS idx_policy_definitions_org_status
    ON policy_definitions (org_id, status, family_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS policy_definition_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    definition_id VARCHAR(36) NOT NULL REFERENCES policy_definitions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only evaluation evidence (masterclass §97 PolicyEvaluationRecord)
CREATE TABLE IF NOT EXISTS policy_evaluations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    policy_name VARCHAR(128) NOT NULL,
    policy_version VARCHAR(64) NOT NULL,
    decision_code VARCHAR(32) NOT NULL,
    reason_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
    subject_ref VARCHAR(128) NOT NULL,
    transaction_ref VARCHAR(64),
    quote_id VARCHAR(36),
    payment_order_id VARCHAR(36),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_policy_evaluations_org_evaluated
    ON policy_evaluations (org_id, evaluated_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_policy_evaluations_org_subject
    ON policy_evaluations (org_id, subject_ref) WHERE deleted_at IS NULL;

-- Seed a sandbox default limits policy (inactive rules stub — app enforces)
INSERT INTO policy_definitions (id, org_id, policy_name, policy_version, family_code, status, rules, metadata) VALUES
    ('d2000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
     'sandbox.default.limits', '2026.08.1', 'LIMITS', 'ACTIVE',
     '{"per_txn_max":"50000.00","daily_max":"200000.00","currency":"NAD","fidelity":"Synthetic"}'::jsonb,
     '{"note":"Sandbox stub; not BoN Notice 2025 wallet tiers"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
