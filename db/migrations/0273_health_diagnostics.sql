-- Synthetic health diagnostics (health-data-service). Invented orders, specimens, results and reports. No live lab system, no real patient data.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_diagnostic/health_specimen/health_result.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0273:health_diagnostic_order_status:ORDERED')::uuid, 'health_diagnostic_order_status', 'ORDERED', 'Ordered', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_order_status:ACCEPTED')::uuid, 'health_diagnostic_order_status', 'ACCEPTED', 'Accepted', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_order_status:REJECTED')::uuid, 'health_diagnostic_order_status', 'REJECTED', 'Rejected', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_order_status:CLARIFICATION')::uuid, 'health_diagnostic_order_status', 'CLARIFICATION', 'Requires clarification', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_specimen_status:REGISTERED')::uuid, 'health_specimen_status', 'REGISTERED', 'Registered', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_specimen_status:COLLECTED')::uuid, 'health_specimen_status', 'COLLECTED', 'Collected', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_specimen_status:RECEIVED')::uuid, 'health_specimen_status', 'RECEIVED', 'Received at lab', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_specimen_status:REJECTED')::uuid, 'health_specimen_status', 'REJECTED', 'Rejected', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_result_status:PENDING')::uuid, 'health_diagnostic_result_status', 'PENDING', 'Pending', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_result_status:FINAL')::uuid, 'health_diagnostic_result_status', 'FINAL', 'Final', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_result_status:AMENDED')::uuid, 'health_diagnostic_result_status', 'AMENDED', 'Amended', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_result_status:CANCELLED')::uuid, 'health_diagnostic_result_status', 'CANCELLED', 'Cancelled', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_result_status:CRITICAL')::uuid, 'health_diagnostic_result_status', 'CRITICAL', 'Critical', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_report_status:ISSUED')::uuid, 'health_diagnostic_report_status', 'ISSUED', 'Issued', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0273:health_diagnostic_report_status:AMENDED')::uuid, 'health_diagnostic_report_status', 'AMENDED', 'Amended', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_diagnostic_orders (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    encounter_id       UUID REFERENCES health_encounters (id),
    practitioner_code  VARCHAR(64) NOT NULL,
    test_code          VARCHAR(64) NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'ORDERED',
    ordered_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    reason             TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_diagnostic_orders_org_patient ON health_diagnostic_orders (org_id, patient_id, ordered_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_diagnostic_orders_org_status ON health_diagnostic_orders (org_id, status_code) WHERE deleted_at IS NULL;

CREATE TABLE health_diagnostic_order_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    health_diagnostic_order_id UUID NOT NULL REFERENCES health_diagnostic_orders (id),
    old_status               VARCHAR(64),
    new_status               VARCHAR(64) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_diagnostic_order_status_log_org_parent ON health_diagnostic_order_status_log (org_id, health_diagnostic_order_id, changed_at);

CREATE TABLE health_specimens (
    id                UUID PRIMARY KEY,
    org_id            UUID NOT NULL REFERENCES organizations (org_id),
    order_id          UUID NOT NULL REFERENCES health_diagnostic_orders (id),
    specimen_ref      VARCHAR(64) NOT NULL,
    status_code       VARCHAR(64) NOT NULL DEFAULT 'REGISTERED',
    collected_at      TIMESTAMPTZ,
    received_at       TIMESTAMPTZ,
    collected_by      VARCHAR(64),
    rejection_reason  TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_specimens_org_ref ON health_specimens (org_id, specimen_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_specimens_org_order ON health_specimens (org_id, order_id) WHERE deleted_at IS NULL;

CREATE TABLE health_specimen_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    health_specimen_id  UUID NOT NULL REFERENCES health_specimens (id),
    old_status          VARCHAR(64),
    new_status          VARCHAR(64) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_specimen_status_log_org_parent ON health_specimen_status_log (org_id, health_specimen_id, changed_at);

CREATE TABLE health_diagnostic_results (
    id                UUID PRIMARY KEY,
    org_id            UUID NOT NULL REFERENCES organizations (org_id),
    order_id          UUID NOT NULL REFERENCES health_diagnostic_orders (id),
    specimen_id       UUID REFERENCES health_specimens (id),
    result_code       VARCHAR(64) NOT NULL,
    value_text        VARCHAR(255) NOT NULL,
    unit              VARCHAR(40),
    status_code       VARCHAR(64) NOT NULL DEFAULT 'PENDING',
    resulted_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    amended_from_id   UUID REFERENCES health_diagnostic_results (id),
    amendment_reason  TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_health_diagnostic_results_org_order ON health_diagnostic_results (org_id, order_id, resulted_at) WHERE deleted_at IS NULL;

CREATE TABLE health_diagnostic_result_status_log (
    status_log_id             UUID PRIMARY KEY,
    org_id                    UUID NOT NULL REFERENCES organizations (org_id),
    health_diagnostic_result_id UUID NOT NULL REFERENCES health_diagnostic_results (id),
    old_status                VARCHAR(64),
    new_status                VARCHAR(64) NOT NULL,
    reason                    TEXT,
    changed_by_user_id        UUID REFERENCES users (id),
    changed_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_diagnostic_result_status_log_org_parent ON health_diagnostic_result_status_log (org_id, health_diagnostic_result_id, changed_at);

CREATE TABLE health_diagnostic_reports (
    id          UUID PRIMARY KEY,
    org_id      UUID NOT NULL REFERENCES organizations (org_id),
    order_id    UUID NOT NULL REFERENCES health_diagnostic_orders (id),
    result_id   UUID REFERENCES health_diagnostic_results (id),
    report_text TEXT NOT NULL,
    status_code VARCHAR(64) NOT NULL DEFAULT 'ISSUED',
    issued_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    issued_by   VARCHAR(64),
    amended_from_id UUID REFERENCES health_diagnostic_reports (id),
    amendment_reason TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at  TIMESTAMPTZ
);
CREATE INDEX idx_health_diagnostic_reports_org_order ON health_diagnostic_reports (org_id, order_id, issued_at) WHERE deleted_at IS NULL;

CREATE TABLE health_diagnostic_report_status_log (
    status_log_id             UUID PRIMARY KEY,
    org_id                    UUID NOT NULL REFERENCES organizations (org_id),
    health_diagnostic_report_id UUID NOT NULL REFERENCES health_diagnostic_reports (id),
    old_status                VARCHAR(64),
    new_status                VARCHAR(64) NOT NULL,
    reason                    TEXT,
    changed_by_user_id        UUID REFERENCES users (id),
    changed_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_diagnostic_report_status_log_org_parent ON health_diagnostic_report_status_log (org_id, health_diagnostic_report_id, changed_at);