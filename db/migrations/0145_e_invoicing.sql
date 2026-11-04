-- E-invoicing simulation. The NamRA Annual Report 2023/4 (section 5) describes a planned electronic invoicing project that reports sales data to the
-- revenue authority in real time, expected to start by March 2025; its status as at October 2026 is not confirmed. Channels, rules and validation
-- results below are the sandbox's own framework (BUFFR_SANDBOX_FRAMEWORK), not a NamRA specification. Sandbox only (DEC-20).
-- Rollback: drop the tables created here in reverse order.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('723513d9-c766-52b5-b280-240d3ce72d6e', 'einvoice_status', 'SUBMITTED', 'Submitted', 1, true, '{"next":["VALIDATED","REJECTED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('2051cda5-5482-57ad-a7b1-7b59ed3281d9', 'einvoice_status', 'VALIDATED', 'Validated', 2, true, '{"next":["REPORTED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('0c4c5f43-ef57-51dd-a756-2dc9cd1cfb52', 'einvoice_status', 'REJECTED', 'Rejected', 3, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('fd71296a-d8e9-5b00-8632-1866c3ff093b', 'einvoice_status', 'REPORTED', 'Reported to the revenue authority', 4, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('8fe66eef-f03c-5a6c-a4f1-2841dc6833e6', 'einvoice_rule', 'SUPPLIER_REGISTERED', 'The supplier is a registered taxpayer', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('c09992c3-324c-53e6-8a22-48be953f0651', 'einvoice_rule', 'VAT_ARITHMETIC_CORRECT', 'Tax equals the net amount times the standard rate, to the cent', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('ab6f7de3-99dd-5008-89d3-7c5aca43d16c', 'einvoice_rule', 'INVOICE_NUMBER_UNIQUE', 'The invoice number is unique for the supplier', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('83be1614-70f4-56ad-b1a1-0b97a920245b', 'einvoice_rule', 'CURRENCY_CODE_VALID', 'The currency is a three-letter code', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('ab93a5cd-9316-5188-974e-6b6ee55f4a05', 'einvoice_rule', 'ISSUE_DATE_NOT_FUTURE', 'The issue date is not in the future', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('903274e1-ab47-5be0-a804-4a219a26ed6a', 'einvoice_policy', 'REPORTING_MODE', 'How a validated invoice reaches the revenue authority', 1, true, '{"value":"REAL_TIME","source":"NamRA Annual Report 2023/4, section 5 (real-time reporting), planned and unconfirmed"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE einvoice_submissions (
    id                   UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    supplier_taxpayer_id UUID NOT NULL,
    buyer_name           VARCHAR(255) NOT NULL,
    buyer_taxpayer_ref   VARCHAR(40),
    invoice_number       VARCHAR(64) NOT NULL,
    issued_at            TIMESTAMPTZ NOT NULL,
    net_amount           NUMERIC(15,2) NOT NULL,
    vat_amount           NUMERIC(15,2) NOT NULL,
    total_amount         NUMERIC(15,2) NOT NULL,
    currency_code        CHAR(3) NOT NULL DEFAULT 'NAD',
    content_sha256       CHAR(64) NOT NULL,
    reported_at          TIMESTAMPTZ,
    status               VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_einvoice_submissions_org_supplier_number ON einvoice_submissions (org_id, supplier_taxpayer_id, invoice_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_einvoice_submissions_org_status ON einvoice_submissions (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE einvoice_submission_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    einvoice_submission_id      UUID NOT NULL REFERENCES einvoice_submissions (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_einvoice_submission_status_log_org_parent ON einvoice_submission_status_log (org_id, einvoice_submission_id, changed_at);

CREATE TABLE einvoice_validation_events (
    id                    UUID PRIMARY KEY,
    org_id                UUID NOT NULL REFERENCES organizations (org_id),
    einvoice_submission_id UUID NOT NULL REFERENCES einvoice_submissions (id),
    rule_code             VARCHAR(64) NOT NULL,
    passed                BOOLEAN NOT NULL,
    detail                TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_einvoice_validation_events_org_submission ON einvoice_validation_events (org_id, einvoice_submission_id, created_at);
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('0658103f-5289-51c5-b535-e7de31bd0895', 'conformance_exception', 'ref:einvoice_submissions.supplier_taxpayer_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 1, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
