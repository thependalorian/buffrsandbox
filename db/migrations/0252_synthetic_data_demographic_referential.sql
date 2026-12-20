-- Synthetic data demographic profiles and referential integrity checks.
-- Sandbox only: synthetic data, no connection to real persons.
-- Rollback: drop the tables created here, then delete the type_definition rows whose id starts md5('0252:...').

CREATE TABLE synthetic_data_demographic_profiles (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    profile_code            VARCHAR(64) NOT NULL,
    demographics            JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_synthetic_data_demographic_profiles_org_code ON synthetic_data_demographic_profiles (org_id, profile_code) WHERE deleted_at IS NULL;

CREATE TABLE synthetic_data_referential_checks (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    check_code              VARCHAR(64) NOT NULL,
    status                  VARCHAR(64) NOT NULL,
    details                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    run_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_synthetic_data_referential_checks_org_check ON synthetic_data_referential_checks (org_id, check_code) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0252:referential_check_status:PASS')::uuid, 'referential_check_status', 'PASS', 'Pass', 1, true, '{}'::jsonb),
    (md5('0252:referential_check_status:FAIL')::uuid, 'referential_check_status', 'FAIL', 'Fail', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
