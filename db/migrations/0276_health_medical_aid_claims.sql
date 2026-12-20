-- Synthetic health medical aid and claims (health-data-service). Invented data only. No live medical aid or claims system.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_medical/health_coverage/health_claim.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0276:health_claim_status:SUBMITTED')::uuid, 'health_claim_status', 'SUBMITTED', 'Submitted', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_claim_status:UNDER_REVIEW')::uuid, 'health_claim_status', 'UNDER_REVIEW', 'Under review', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_claim_status:APPROVED')::uuid, 'health_claim_status', 'APPROVED', 'Approved', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_claim_status:REJECTED')::uuid, 'health_claim_status', 'REJECTED', 'Rejected', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_claim_status:PAID')::uuid, 'health_claim_status', 'PAID', 'Paid', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_coverage_status:ACTIVE')::uuid, 'health_coverage_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_coverage_status:SUSPENDED')::uuid, 'health_coverage_status', 'SUSPENDED', 'Suspended', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0276:health_coverage_status:EXPIRED')::uuid, 'health_coverage_status', 'EXPIRED', 'Expired', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_medical_aid_schemes (
    id          UUID PRIMARY KEY,
    org_id      UUID NOT NULL REFERENCES organizations (org_id),
    scheme_code VARCHAR(64) NOT NULL,
    scheme_name VARCHAR(200) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_medical_aid_schemes_org_code ON health_medical_aid_schemes (org_id, scheme_code) WHERE deleted_at IS NULL;

CREATE TABLE health_medical_aid_members (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    patient_id      UUID NOT NULL REFERENCES health_patients (id),
    scheme_id       UUID NOT NULL REFERENCES health_medical_aid_schemes (id),
    member_number   VARCHAR(64) NOT NULL,
    status_code     VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    effective_from  DATE NOT NULL,
    effective_to    DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_medical_aid_members_org_number ON health_medical_aid_members (org_id, member_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_medical_aid_members_org_patient ON health_medical_aid_members (org_id, patient_id) WHERE deleted_at IS NULL;

CREATE TABLE health_medical_aid_member_status_log (
    status_log_id              UUID PRIMARY KEY,
    org_id                     UUID NOT NULL REFERENCES organizations (org_id),
    health_medical_aid_member_id UUID NOT NULL REFERENCES health_medical_aid_members (id),
    old_status                 VARCHAR(64),
    new_status                 VARCHAR(64) NOT NULL,
    reason                     TEXT,
    changed_by_user_id         UUID REFERENCES users (id),
    changed_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_medical_aid_member_status_log_org_parent ON health_medical_aid_member_status_log (org_id, health_medical_aid_member_id, changed_at);

CREATE TABLE health_coverage (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    member_id       UUID NOT NULL REFERENCES health_medical_aid_members (id),
    benefit_code    VARCHAR(64) NOT NULL,
    status_code     VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    annual_limit    NUMERIC(15,2) NOT NULL DEFAULT 0,
    used_amount     NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code   CHAR(3) NOT NULL DEFAULT 'NAD',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_health_coverage_org_member ON health_coverage (org_id, member_id) WHERE deleted_at IS NULL;

CREATE TABLE health_coverage_status_log (
    status_log_id    UUID PRIMARY KEY,
    org_id           UUID NOT NULL REFERENCES organizations (org_id),
    health_coverage_id UUID NOT NULL REFERENCES health_coverage (id),
    old_status       VARCHAR(64),
    new_status       VARCHAR(64) NOT NULL,
    reason           TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_coverage_status_log_org_parent ON health_coverage_status_log (org_id, health_coverage_id, changed_at);

CREATE TABLE health_claims (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    patient_id      UUID NOT NULL REFERENCES health_patients (id),
    member_id       UUID REFERENCES health_medical_aid_members (id),
    claim_number    VARCHAR(64) NOT NULL,
    status_code     VARCHAR(64) NOT NULL DEFAULT 'SUBMITTED',
    total_amount    NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code   CHAR(3) NOT NULL DEFAULT 'NAD',
    submitted_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    adjudicated_at  TIMESTAMPTZ,
    paid_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_claims_org_number ON health_claims (org_id, claim_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_claims_org_patient ON health_claims (org_id, patient_id, submitted_at) WHERE deleted_at IS NULL;

CREATE TABLE health_claim_status_log (
    status_log_id  UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    health_claim_id UUID NOT NULL REFERENCES health_claims (id),
    old_status     VARCHAR(64),
    new_status     VARCHAR(64) NOT NULL,
    reason         TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_claim_status_log_org_parent ON health_claim_status_log (org_id, health_claim_id, changed_at);

CREATE TABLE health_claim_items (
    id          UUID PRIMARY KEY,
    org_id      UUID NOT NULL REFERENCES organizations (org_id),
    claim_id    UUID NOT NULL REFERENCES health_claims (id),
    item_code   VARCHAR(64) NOT NULL,
    description TEXT,
    quantity    NUMERIC(10,2) NOT NULL DEFAULT 1,
    unit_price  NUMERIC(15,2) NOT NULL DEFAULT 0,
    amount      NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at  TIMESTAMPTZ
);
CREATE INDEX idx_health_claim_items_org_claim ON health_claim_items (org_id, claim_id);