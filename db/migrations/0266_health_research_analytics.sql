-- Synthetic health research and analytics. Invented approvals and aggregates. No real data.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0266:health_research_status:PENDING')::uuid, 'health_research_status', 'PENDING', 'Pending review', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0266:health_research_status:APPROVED')::uuid, 'health_research_status', 'APPROVED', 'Approved', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0266:health_research_status:REJECTED')::uuid, 'health_research_status', 'REJECTED', 'Rejected', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0266:health_research_status:EXPIRED')::uuid, 'health_research_status', 'EXPIRED', 'Expired', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0266:health_deletion_status:REQUESTED')::uuid, 'health_deletion_status', 'REQUESTED', 'Requested', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0266:health_deletion_status:IN_PROGRESS')::uuid, 'health_deletion_status', 'IN_PROGRESS', 'In progress', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0266:health_deletion_status:COMPLETED')::uuid, 'health_deletion_status', 'COMPLETED', 'Completed', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0266:electronic_transaction_basis:HEALTH_RESEARCH')::uuid, 'electronic_transaction_basis', 'HEALTH_RESEARCH', 'Synthetic health research and analytics', 25, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)"],"sector_instruments":["Namibia National Digital Health Policy 2026-2036 (launched 6 February 2026)"],"services":["health-data-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of research approvals and analytics. No real data.","basis_evidence":"Every state change writes audit evidence through the service audit path."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_research_approvals (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    study_ref      VARCHAR(64) NOT NULL,
    title          VARCHAR(255) NOT NULL,
    status         VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    approved_by_user_id UUID REFERENCES users (id),
    expires_at     TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_research_approvals_org_ref ON health_research_approvals (org_id, study_ref) WHERE deleted_at IS NULL;

CREATE TABLE health_research_approval_status_log (
    status_log_id                UUID PRIMARY KEY,
    org_id                       UUID NOT NULL REFERENCES organizations (org_id),
    health_research_approval_id  UUID NOT NULL REFERENCES health_research_approvals (id),
    old_status                   VARCHAR(50),
    new_status                   VARCHAR(50) NOT NULL,
    reason                       TEXT,
    changed_by_user_id           UUID REFERENCES users (id),
    changed_at                   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_research_approval_status_log_org_parent ON health_research_approval_status_log (org_id, health_research_approval_id, changed_at);

CREATE TABLE health_analytics_aggregates (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    metric_code   VARCHAR(64) NOT NULL,
    period_start  TIMESTAMPTZ NOT NULL,
    period_end    TIMESTAMPTZ NOT NULL,
    value         NUMERIC(15,4) NOT NULL,
    sample_count  INTEGER NOT NULL DEFAULT 0,
    currency_code CHAR(3),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE INDEX idx_health_analytics_aggregates_org_metric_period ON health_analytics_aggregates (org_id, metric_code, period_start);

CREATE TABLE health_data_deletion_requests (
    id            UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    patient_id    UUID NOT NULL REFERENCES health_patients (id),
    status        VARCHAR(50) NOT NULL DEFAULT 'REQUESTED',
    requested_by_user_id UUID REFERENCES users (id),
    completed_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ
);
CREATE INDEX idx_health_data_deletion_requests_org_patient ON health_data_deletion_requests (org_id, patient_id) WHERE deleted_at IS NULL;