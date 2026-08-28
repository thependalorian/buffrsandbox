-- 0005_lifecycle.sql (Phase 2)

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-000d-4000-8000-000000000001', 'exit_onward_path', 'PILOT', 'Pilot with host bank', 1, true),
    ('b0000001-000d-4000-8000-000000000002', 'exit_onward_path', 'STATUTORY', 'Statutory sandbox track', 2, true),
    ('b0000001-000d-4000-8000-000000000003', 'exit_onward_path', 'WIND_DOWN', 'Wind down', 3, true),
    ('b0000001-000d-4000-8000-000000000004', 'exit_onward_path', 'REJECT', 'Reject / no further', 4, true),
    ('b0000001-000e-4000-8000-000000000001', 'exit_certificate_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-000e-4000-8000-000000000002', 'exit_certificate_status', 'ISSUED', 'Issued', 2, true),
    ('b0000001-000e-4000-8000-000000000003', 'exit_certificate_status', 'REVOKED', 'Revoked', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS sandbox_applications (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    applicant_org_id VARCHAR(36) NOT NULL,
    track VARCHAR(32) NOT NULL DEFAULT 'FULL',
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    title VARCHAR(300) NOT NULL,
    form_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    eligibility_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    sla_due_at TIMESTAMPTZ,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sandbox_applications_org
    ON sandbox_applications (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sandbox_applications_applicant
    ON sandbox_applications (applicant_org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS sandbox_application_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sandbox_application_status_log_app
    ON sandbox_application_status_log (application_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS application_regulators (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    regulator_id VARCHAR(36) NOT NULL REFERENCES regulators(id),
    assigned_officer_id VARCHAR(36),
    review_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_application_regulators_app_reg UNIQUE (application_id, regulator_id)
);

CREATE INDEX IF NOT EXISTS idx_application_regulators_org
    ON application_regulators (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS application_rail_products (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    rail_product_id VARCHAR(36) NOT NULL REFERENCES rail_products(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_application_rail_products_app_rail UNIQUE (application_id, rail_product_id)
);

CREATE INDEX IF NOT EXISTS idx_application_rail_products_org
    ON application_rail_products (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS testing_agreements (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    consumer_cap INT NOT NULL DEFAULT 100,
    max_txn_value NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    signed_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_testing_agreements_consumer_cap CHECK (consumer_cap > 0 AND consumer_cap <= 10000)
);

CREATE INDEX IF NOT EXISTS idx_testing_agreements_org
    ON testing_agreements (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS sandbox_activity_logs (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    activity_type VARCHAR(64) NOT NULL,
    summary TEXT,
    metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sandbox_activity_logs_app
    ON sandbox_activity_logs (org_id, application_id, created_at DESC);

CREATE TABLE IF NOT EXISTS exit_pack_artifacts (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    artifact_type VARCHAR(64) NOT NULL,
    storage_uri TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sandbox_exit_certificates (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    onward_path VARCHAR(32) NOT NULL,
    evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    issued_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sandbox_exit_certificates_org
    ON sandbox_exit_certificates (org_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS sandbox_exit_certificate_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    certificate_id VARCHAR(36) NOT NULL REFERENCES sandbox_exit_certificates(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
