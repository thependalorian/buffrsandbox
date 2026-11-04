-- Tax administration simulation: synthetic taxpayers, accounts, returns, assessments, payments, refunds, amnesty enrolment and tax clearance.
-- Sandbox only: nothing connects to NamRA or its systems and every amount is synthetic (DEC-20, DEC-21). Taxpayer references use the sandbox's own
-- format because no public format exists. Soft references to other services' records are registered as conformance exceptions (see 0046).
-- A reversal is a new payments row that references the original; settled and accepted are separate statuses.
-- Rollback: drop the tables created here in reverse order.

CREATE TABLE taxpayers (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    taxpayer_ref       VARCHAR(40) NOT NULL,
    taxpayer_type_code VARCHAR(64) NOT NULL,
    legal_name         VARCHAR(255) NOT NULL,
    synthetic_party_id UUID,
    id_verification_id UUID,
    electronic_filer   BOOLEAN NOT NULL DEFAULT false,
    status             VARCHAR(50) NOT NULL,
    registered_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata           JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_taxpayers_org_ref ON taxpayers (org_id, taxpayer_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_taxpayers_org_status ON taxpayers (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE taxpayer_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    taxpayer_id      UUID NOT NULL REFERENCES taxpayers (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_taxpayer_status_log_org_parent ON taxpayer_status_log (org_id, taxpayer_id, changed_at);

CREATE TABLE tax_accounts (
    id               UUID PRIMARY KEY,
    org_id           UUID NOT NULL REFERENCES organizations (org_id),
    taxpayer_id      UUID NOT NULL REFERENCES taxpayers (id),
    tax_type_code    VARCHAR(64) NOT NULL,
    status           VARCHAR(50) NOT NULL,
    opened_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_tax_accounts_org_taxpayer_type ON tax_accounts (org_id, taxpayer_id, tax_type_code) WHERE deleted_at IS NULL;

CREATE TABLE tax_account_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_account_id      UUID NOT NULL REFERENCES tax_accounts (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_account_status_log_org_parent ON tax_account_status_log (org_id, tax_account_id, changed_at);

CREATE TABLE tax_returns (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    tax_account_id      UUID NOT NULL REFERENCES tax_accounts (id),
    period_start        DATE NOT NULL,
    period_end          DATE NOT NULL,
    due_date            DATE NOT NULL,
    filing_channel_code VARCHAR(64),
    base_amount         NUMERIC(15,2) NOT NULL DEFAULT 0,
    tax_amount          NUMERIC(15,2) NOT NULL DEFAULT 0,
    deductible_amount   NUMERIC(15,2) NOT NULL DEFAULT 0,
    net_amount          NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code       CHAR(3) NOT NULL DEFAULT 'NAD',
    esignature_id       UUID,
    filed_at            TIMESTAMPTZ,
    status              VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_tax_returns_org_account_period ON tax_returns (org_id, tax_account_id, period_start) WHERE deleted_at IS NULL;
CREATE INDEX idx_tax_returns_org_status_due_date ON tax_returns (org_id, status, due_date) WHERE deleted_at IS NULL;

CREATE TABLE tax_return_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_return_id      UUID NOT NULL REFERENCES tax_returns (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_return_status_log_org_parent ON tax_return_status_log (org_id, tax_return_id, changed_at);

CREATE TABLE tax_assessments (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    tax_return_id  UUID NOT NULL REFERENCES tax_returns (id),
    capital_amount NUMERIC(15,2) NOT NULL,
    penalty_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    interest_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    total_amount   NUMERIC(15,2) NOT NULL,
    paid_amount    NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code  CHAR(3) NOT NULL DEFAULT 'NAD',
    due_date       DATE NOT NULL,
    status         VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_tax_assessments_org_return ON tax_assessments (org_id, tax_return_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tax_assessments_org_status_due_date ON tax_assessments (org_id, status, due_date) WHERE deleted_at IS NULL;

CREATE TABLE tax_assessment_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_assessment_id      UUID NOT NULL REFERENCES tax_assessments (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_assessment_status_log_org_parent ON tax_assessment_status_log (org_id, tax_assessment_id, changed_at);

CREATE TABLE tax_payments (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    tax_assessment_id   UUID NOT NULL REFERENCES tax_assessments (id),
    payment_kind_code   VARCHAR(64) NOT NULL,
    reverses_payment_id UUID REFERENCES tax_payments (id),
    amount              NUMERIC(15,2) NOT NULL,
    currency_code       CHAR(3) NOT NULL DEFAULT 'NAD',
    rail_code           VARCHAR(64) NOT NULL,
    payment_order_id    UUID,
    idempotency_key     VARCHAR(128) NOT NULL,
    accepted_at         TIMESTAMPTZ,
    settled_at          TIMESTAMPTZ,
    status              VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_tax_payments_org_idempotency ON tax_payments (org_id, idempotency_key) WHERE deleted_at IS NULL;
CREATE INDEX idx_tax_payments_org_assessment ON tax_payments (org_id, tax_assessment_id) WHERE deleted_at IS NULL;

CREATE TABLE tax_payment_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_payment_id      UUID NOT NULL REFERENCES tax_payments (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_payment_status_log_org_parent ON tax_payment_status_log (org_id, tax_payment_id, changed_at);

CREATE TABLE tax_refunds (
    id                   UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    tax_return_id        UUID NOT NULL REFERENCES tax_returns (id),
    amount               NUMERIC(15,2) NOT NULL,
    currency_code        CHAR(3) NOT NULL DEFAULT 'NAD',
    verification_note    TEXT,
    payout_transaction_id UUID,
    status               VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_tax_refunds_org_return ON tax_refunds (org_id, tax_return_id) WHERE deleted_at IS NULL;

CREATE TABLE tax_refund_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_refund_id      UUID NOT NULL REFERENCES tax_refunds (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_refund_status_log_org_parent ON tax_refund_status_log (org_id, tax_refund_id, changed_at);

CREATE TABLE tax_amnesty_enrolments (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    taxpayer_id             UUID NOT NULL REFERENCES taxpayers (id),
    tax_assessment_id       UUID NOT NULL REFERENCES tax_assessments (id),
    capital_due_amount      NUMERIC(15,2) NOT NULL,
    waived_penalty_amount   NUMERIC(15,2) NOT NULL DEFAULT 0,
    waived_interest_amount  NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code           CHAR(3) NOT NULL DEFAULT 'NAD',
    window_start            DATE NOT NULL,
    window_end              DATE NOT NULL,
    status                  VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_tax_amnesty_enrolments_org_assessment ON tax_amnesty_enrolments (org_id, tax_assessment_id) WHERE deleted_at IS NULL;

CREATE TABLE tax_amnesty_enrolment_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_amnesty_enrolment_id      UUID NOT NULL REFERENCES tax_amnesty_enrolments (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_amnesty_enrolment_status_log_org_parent ON tax_amnesty_enrolment_status_log (org_id, tax_amnesty_enrolment_id, changed_at);

CREATE TABLE tax_clearance_certificates (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    taxpayer_id        UUID NOT NULL REFERENCES taxpayers (id),
    certificate_number VARCHAR(64) NOT NULL,
    issued_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid_until        TIMESTAMPTZ NOT NULL,
    content_sha256     CHAR(64) NOT NULL,
    status             VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_tax_clearance_certificates_org_number ON tax_clearance_certificates (org_id, certificate_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_tax_clearance_certificates_org_taxpayer ON tax_clearance_certificates (org_id, taxpayer_id) WHERE deleted_at IS NULL;

CREATE TABLE tax_clearance_certificate_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    tax_clearance_certificate_id      UUID NOT NULL REFERENCES tax_clearance_certificates (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tax_clearance_certificate_status_log_org_parent ON tax_clearance_certificate_status_log (org_id, tax_clearance_certificate_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('2c51e4ee-6d72-5d66-bc60-896887cb5e73', 'conformance_exception', 'ref:taxpayers.synthetic_party_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 1, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb),
    ('0edf4f4a-1841-5514-a934-a53f1f356635', 'conformance_exception', 'ref:taxpayers.id_verification_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 2, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb),
    ('f3e73773-4e25-5eca-89f8-d659fbc53551', 'conformance_exception', 'ref:tax_returns.esignature_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 3, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb),
    ('f88c6e54-c597-5139-9dfe-aef4934fc72d', 'conformance_exception', 'ref:tax_payments.payment_order_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 4, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb),
    ('d9e75611-a297-560e-ae71-f6331d6da252', 'conformance_exception', 'ref:tax_refunds.payout_transaction_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 5, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
