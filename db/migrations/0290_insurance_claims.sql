-- Insurance policies and claims (G-106). Synthetic simulation only.
-- Covers death, disability, severe illness, impairment, retrenchment, funeral, motor, property, glass, injury/illness, maternity lines.
-- Owned by health-data-service (insurance-claims surface). Rollback: drop tables in reverse order.

CREATE TABLE insurance_policies (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    policy_ref          VARCHAR(40) NOT NULL,
    insured_member_ref  VARCHAR(80) NOT NULL,
    product_line_code   VARCHAR(64) NOT NULL,
    product_type_code   VARCHAR(64) NOT NULL,
    benefit_option_code VARCHAR(64),
    start_date          DATE NOT NULL,
    end_date            DATE,
    premium_amount      NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code       CHAR(3) NOT NULL,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_insurance_policies_org_ref ON insurance_policies (org_id, policy_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_policies_org_status ON insurance_policies (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_policies_org_member ON insurance_policies (org_id, insured_member_ref) WHERE deleted_at IS NULL;

CREATE TABLE insurance_policy_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    insurance_policy_id UUID NOT NULL REFERENCES insurance_policies (id),
    old_status          VARCHAR(50),
    new_status          VARCHAR(50) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_insurance_policy_status_log_org_parent ON insurance_policy_status_log (org_id, insurance_policy_id, changed_at);

CREATE TABLE insurance_claims (
    id                    UUID PRIMARY KEY,
    org_id                UUID NOT NULL REFERENCES organizations (org_id),
    claim_ref             VARCHAR(40) NOT NULL,
    insurance_policy_id   UUID NOT NULL REFERENCES insurance_policies (id),
    claim_type_code       VARCHAR(64) NOT NULL,
    claim_status_code     VARCHAR(64) NOT NULL DEFAULT 'SUBMITTED',
    incident_date         DATE,
    reported_date         DATE NOT NULL DEFAULT CURRENT_DATE,
    claimed_amount        NUMERIC(15,2) NOT NULL DEFAULT 0,
    approved_amount       NUMERIC(15,2),
    currency_code         CHAR(3) NOT NULL,
    rejection_reason_code VARCHAR(64),
    impairment_assessment_id UUID REFERENCES insurance_impairment_assessments (id),
    notes                 TEXT,
    created_by_user_id    UUID REFERENCES users (id),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at            TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_insurance_claims_org_ref ON insurance_claims (org_id, claim_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_claims_org_status ON insurance_claims (org_id, claim_status_code) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_claims_org_policy ON insurance_claims (org_id, insurance_policy_id) WHERE deleted_at IS NULL;

CREATE TABLE insurance_claim_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    insurance_claim_id  UUID NOT NULL REFERENCES insurance_claims (id),
    old_status          VARCHAR(50),
    new_status          VARCHAR(50) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_insurance_claim_status_log_org_parent ON insurance_claim_status_log (org_id, insurance_claim_id, changed_at);

CREATE TABLE insurance_claim_items (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    insurance_claim_id  UUID NOT NULL REFERENCES insurance_claims (id),
    item_code           VARCHAR(64) NOT NULL,
    description         TEXT,
    amount              NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code       CHAR(3) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE INDEX idx_insurance_claim_items_org_claim ON insurance_claim_items (org_id, insurance_claim_id) WHERE deleted_at IS NULL;

CREATE TABLE insurance_claim_documents (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    insurance_claim_id  UUID NOT NULL REFERENCES insurance_claims (id),
    document_type_code  VARCHAR(64) NOT NULL,
    file_ref            VARCHAR(255) NOT NULL,
    uploaded_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    uploaded_by_user_id UUID REFERENCES users (id),
    deleted_at          TIMESTAMPTZ
);
CREATE INDEX idx_insurance_claim_documents_org_claim ON insurance_claim_documents (org_id, insurance_claim_id) WHERE deleted_at IS NULL;