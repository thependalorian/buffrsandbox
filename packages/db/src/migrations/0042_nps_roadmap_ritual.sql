-- 0042_nps_roadmap_ritual.sql
-- B12 masterclass §107 — NPS Strategy 2030 as policy-roadmap alignment engine.
-- Owned by nps-roadmap-service (nps_roadmap_*). Themes already in type_definition
-- (nps_2030_theme from 0036). Do NOT fold ritual ownership into evidence_* or FMI rails.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0076-4000-8000-000000000001', 'nps_roadmap_review_status', 'DRAFT', 'Draft quarterly review', 1, true, '{"masterclass":"§107"}'::jsonb),
    ('b0000001-0076-4000-8000-000000000002', 'nps_roadmap_review_status', 'IN_REVIEW', 'Under HITL review', 2, true, '{}'::jsonb),
    ('b0000001-0076-4000-8000-000000000003', 'nps_roadmap_review_status', 'APPROVED', 'HITL-approved ritual record', 3, true, '{"auto_licence":false}'::jsonb),
    ('b0000001-0076-4000-8000-000000000004', 'nps_roadmap_review_status', 'REJECTED', 'Rejected / incomplete commitments', 4, true, '{}'::jsonb),
    ('b0000001-0077-4000-8000-000000000001', 'nps_roadmap_capability_kind', 'INTEROPERABILITY', 'Interoperability capability', 1, true, '{"masterclass":"§107"}'::jsonb),
    ('b0000001-0077-4000-8000-000000000002', 'nps_roadmap_capability_kind', 'RESILIENCE', 'Resilience / trust capability', 2, true, '{}'::jsonb),
    ('b0000001-0077-4000-8000-000000000003', 'nps_roadmap_capability_kind', 'INCLUSION', 'Inclusion capability', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS nps_roadmap_reviews (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    period_label VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    title VARCHAR(200) NOT NULL,
    summary TEXT,
    hitl_approved BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_nps_roadmap_reviews_org_period UNIQUE (org_id, period_label)
);
CREATE INDEX IF NOT EXISTS idx_nps_roadmap_reviews_org_status
    ON nps_roadmap_reviews (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS nps_roadmap_review_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    review_id VARCHAR(36) NOT NULL REFERENCES nps_roadmap_reviews(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nps_roadmap_commitments (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    review_id VARCHAR(36) NOT NULL REFERENCES nps_roadmap_reviews(id),
    theme_code VARCHAR(32) NOT NULL,
    capability_kind_code VARCHAR(32) NOT NULL,
    title VARCHAR(200) NOT NULL,
    kpi_summary TEXT,
    evidence_pack_id VARCHAR(36),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_nps_roadmap_commitments_org_review
    ON nps_roadmap_commitments (org_id, review_id) WHERE deleted_at IS NULL;
