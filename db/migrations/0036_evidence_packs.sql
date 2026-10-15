-- 0036_evidence_packs.sql
-- B10 masterclass §§18, 58, 100 — evidence pack gate artefacts (not auto-licence).
-- Owned by sandbox-lifecycle-service (evidence_*). Links releases / capabilities to legal basis.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0056-4000-8000-000000000001', 'evidence_pack_status', 'DRAFT', 'Draft pack', 1, true, '{}'::jsonb),
    ('b0000001-0056-4000-8000-000000000002', 'evidence_pack_status', 'READY', 'Ready for HITL review', 2, true, '{}'::jsonb),
    ('b0000001-0056-4000-8000-000000000003', 'evidence_pack_status', 'APPROVED', 'HITL-approved (sandbox)', 3, true, '{"auto_licence":false}'::jsonb),
    ('b0000001-0056-4000-8000-000000000004', 'evidence_pack_status', 'REJECTED', 'Rejected', 4, true, '{}'::jsonb),
    ('b0000001-0057-4000-8000-000000000001', 'evidence_item_kind', 'LEGAL_BASIS', 'Legal basis citation', 1, true, '{"masterclass":"§18"}'::jsonb),
    ('b0000001-0057-4000-8000-000000000002', 'evidence_item_kind', 'RISK_ASSESSMENT', 'Risk assessment', 2, true, '{}'::jsonb),
    ('b0000001-0057-4000-8000-000000000003', 'evidence_item_kind', 'CONTROL', 'Control description / config', 3, true, '{}'::jsonb),
    ('b0000001-0057-4000-8000-000000000004', 'evidence_item_kind', 'REPORTING', 'Reporting / metric artefact', 4, true, '{}'::jsonb),
    ('b0000001-0057-4000-8000-000000000005', 'evidence_item_kind', 'CUSTOMER_PROTECTION', 'Customer protection impact', 5, true, '{}'::jsonb),
    ('b0000001-0057-4000-8000-000000000006', 'evidence_item_kind', 'EVENT_SAMPLE', 'Immutable event sample / correlation', 6, true, '{"masterclass":"§58"}'::jsonb),
    ('b0000001-0058-4000-8000-000000000001', 'nps_2030_theme', 'USER_CENTRICITY', 'User-Centricity', 1, true, '{"masterclass":"§107"}'::jsonb),
    ('b0000001-0058-4000-8000-000000000002', 'nps_2030_theme', 'TRUST_RESILIENCE', 'Trust and Resilience', 2, true, '{}'::jsonb),
    ('b0000001-0058-4000-8000-000000000003', 'nps_2030_theme', 'DIGITAL_ENABLEMENT', 'Digital Enablement', 3, true, '{}'::jsonb),
    ('b0000001-0058-4000-8000-000000000004', 'nps_2030_theme', 'STRATEGIC_FORESIGHT', 'Strategic Foresight and Innovation', 4, true, '{}'::jsonb),
    ('b0000001-0058-4000-8000-000000000005', 'nps_2030_theme', 'KNOWLEDGE_COMMUNITIES', 'Knowledge Communities', 5, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS evidence_packs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    capability_code VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    application_id VARCHAR(36),
    nps_2030_theme_code VARCHAR(32),
    legal_basis_summary TEXT,
    hitl_approved BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_evidence_packs_org_status
    ON evidence_packs (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS evidence_pack_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    pack_id VARCHAR(36) NOT NULL REFERENCES evidence_packs(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence_pack_items (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    pack_id VARCHAR(36) NOT NULL REFERENCES evidence_packs(id),
    kind_code VARCHAR(32) NOT NULL,
    title VARCHAR(200) NOT NULL,
    body TEXT,
    reference_uri TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_evidence_pack_items_org_pack
    ON evidence_pack_items (org_id, pack_id) WHERE deleted_at IS NULL;
