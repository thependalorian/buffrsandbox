-- Cross-border evidence records for multi-supervisor review.
-- Sandbox only: synthetic data, no connection to real regulators or cross-border systems.
-- Rollback: drop the table created here, then delete the type_definition rows whose id starts md5('0245:...').

CREATE TABLE cross_border_evidence_records (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    application_id          UUID,
    source_regulator_code   VARCHAR(32),
    target_jurisdiction     VARCHAR(64),
    evidence_type_code      VARCHAR(64) NOT NULL,
    payload                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    status                  VARCHAR(50) NOT NULL DEFAULT 'RECORDED',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_cross_border_evidence_org_status ON cross_border_evidence_records (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_cross_border_evidence_org_app ON cross_border_evidence_records (org_id, application_id) WHERE deleted_at IS NULL;

CREATE TABLE cross_border_evidence_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    cross_border_evidence_id UUID NOT NULL REFERENCES cross_border_evidence_records (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cross_border_evidence_status_log_org_parent ON cross_border_evidence_status_log (org_id, cross_border_evidence_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0245:cross_border_evidence_type:DOCUMENT')::uuid, 'cross_border_evidence_type', 'DOCUMENT', 'Document', 1, true, '{}'::jsonb),
    (md5('0245:cross_border_evidence_type:ATTESTATION')::uuid, 'cross_border_evidence_type', 'ATTESTATION', 'Attestation', 2, true, '{}'::jsonb),
    (md5('0245:cross_border_evidence_type:TRANSACTION')::uuid, 'cross_border_evidence_type', 'TRANSACTION', 'Transaction', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0245:cross_border_evidence_status:RECORDED')::uuid, 'cross_border_evidence_status', 'RECORDED', 'Recorded', 1, true, '{"next":["VERIFIED","REJECTED"]}'::jsonb),
    (md5('0245:cross_border_evidence_status:VERIFIED')::uuid, 'cross_border_evidence_status', 'VERIFIED', 'Verified', 2, true, '{"next":[]}'::jsonb),
    (md5('0245:cross_border_evidence_status:REJECTED')::uuid, 'cross_border_evidence_status', 'REJECTED', 'Rejected', 3, true, '{"next":["RECORDED"]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
