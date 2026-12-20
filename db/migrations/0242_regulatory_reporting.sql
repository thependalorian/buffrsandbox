-- Regulatory reporting catalogue: one immutable-ish report record per submission, with status log.
-- Sandbox only: synthetic data, no connection to real regulators or reporting systems.
-- Legal basis: Namibia payment system determinations; PSD-12; Electronic Transactions Act 4 of 2019; NAMFISA sandbox guidance.
-- Rollback: drop the tables created here in reverse order.

CREATE TABLE regulatory_reports (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    report_type_code        VARCHAR(64) NOT NULL,
    report_ref              VARCHAR(128),
    reporting_period_start   DATE,
    reporting_period_end    DATE,
    payload                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    status                  VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED',
    submitted_by_user_id    UUID REFERENCES users (id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_regulatory_reports_org_type_created ON regulatory_reports (org_id, report_type_code, created_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_regulatory_reports_org_status ON regulatory_reports (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE regulatory_report_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    regulatory_report_id    UUID NOT NULL REFERENCES regulatory_reports (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_regulatory_report_status_log_org_parent ON regulatory_report_status_log (org_id, regulatory_report_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b2c3d4e5-f6a7-8901-bcde-f12345678901', 'regulatory_report_type', 'PAYMENT', 'Payment regulatory report', 1, true, '{"owner":"Platform lead"}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678902', 'regulatory_report_type', 'REMITTANCE', 'Remittance regulatory report', 2, true, '{"owner":"Platform lead"}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678903', 'regulatory_report_type', 'MICROLENDING', 'Microlending regulatory report', 3, true, '{"owner":"Platform lead"}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678904', 'regulatory_report_type', 'CROWDFUNDING', 'Crowdfunding regulatory report', 4, true, '{"owner":"Platform lead"}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678905', 'regulatory_report_type', 'VIRTUAL_ASSET', 'Virtual asset regulatory report', 5, true, '{"owner":"Platform lead"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b2c3d4e5-f6a7-8901-bcde-f12345678911', 'regulatory_report_status', 'SUBMITTED', 'Submitted', 1, true, '{"next":["ACCEPTED","REJECTED","WITHDRAWN"]}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678912', 'regulatory_report_status', 'ACCEPTED', 'Accepted', 2, true, '{"next":[]}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678913', 'regulatory_report_status', 'REJECTED', 'Rejected', 3, true, '{"next":["SUBMITTED"]}'::jsonb),
    ('b2c3d4e5-f6a7-8901-bcde-f12345678914', 'regulatory_report_status', 'WITHDRAWN', 'Withdrawn', 4, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
