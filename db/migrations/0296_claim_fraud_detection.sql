-- Claim fraud detection for insurance claims (G-108). Synthetic simulation only.
-- Owned by financial-intelligence-service (claim fraud surface). Reuses insurance_claims by reference; no shared SQL writes.
-- Rollback: drop tables in reverse order; delete type_definition rows whose domain starts with claim_fraud_.

CREATE TABLE claim_fraud_assessments (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    claim_ref           VARCHAR(80) NOT NULL,
    insurance_claim_id  UUID,
    claim_type_code     VARCHAR(64),
    claimed_amount      NUMERIC(15,2),
    currency_code       CHAR(3),
    risk_score          INTEGER NOT NULL DEFAULT 0,
    risk_level_code     VARCHAR(32) NOT NULL DEFAULT 'LOW',
    indicators          JSONB NOT NULL DEFAULT '[]'::jsonb,
    status              VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    assessed_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_claim_fraud_assessments_org_ref ON claim_fraud_assessments (org_id, claim_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_claim_fraud_assessments_org_status ON claim_fraud_assessments (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_claim_fraud_assessments_org_risk ON claim_fraud_assessments (org_id, risk_level_code) WHERE deleted_at IS NULL;

CREATE TABLE claim_fraud_assessment_status_log (
    status_log_id               UUID PRIMARY KEY,
    org_id                      UUID NOT NULL REFERENCES organizations (org_id),
    claim_fraud_assessment_id   UUID NOT NULL REFERENCES claim_fraud_assessments (id),
    old_status                  VARCHAR(50),
    new_status                  VARCHAR(50) NOT NULL,
    reason                      TEXT,
    changed_by_user_id          UUID REFERENCES users (id),
    changed_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_claim_fraud_assessment_status_log_org_parent ON claim_fraud_assessment_status_log (org_id, claim_fraud_assessment_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0296:claim_fraud_risk_level:LOW')::uuid, 'claim_fraud_risk_level', 'LOW', 'Low risk', 1, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_risk_level:MEDIUM')::uuid, 'claim_fraud_risk_level', 'MEDIUM', 'Medium risk', 2, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_risk_level:HIGH')::uuid, 'claim_fraud_risk_level', 'HIGH', 'High risk', 3, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_risk_level:CRITICAL')::uuid, 'claim_fraud_risk_level', 'CRITICAL', 'Critical risk', 4, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_status:OPEN')::uuid, 'claim_fraud_status', 'OPEN', 'Open', 1, true, '{"source":"G-108","next":["IN_REVIEW","CLEARED","CONFIRMED_FRAUD"]}'::jsonb),
    (md5('0296:claim_fraud_status:IN_REVIEW')::uuid, 'claim_fraud_status', 'IN_REVIEW', 'In review', 2, true, '{"source":"G-108","next":["CLEARED","CONFIRMED_FRAUD"]}'::jsonb),
    (md5('0296:claim_fraud_status:CLEARED')::uuid, 'claim_fraud_status', 'CLEARED', 'Cleared', 3, true, '{"source":"G-108","next":[]}'::jsonb),
    (md5('0296:claim_fraud_status:CONFIRMED_FRAUD')::uuid, 'claim_fraud_status', 'CONFIRMED_FRAUD', 'Confirmed fraud', 4, true, '{"source":"G-108","next":[]}'::jsonb),
    (md5('0296:claim_fraud_indicator:HIGH_AMOUNT')::uuid, 'claim_fraud_indicator', 'HIGH_AMOUNT', 'Claimed amount above threshold', 1, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_indicator:DUPLICATE_CLAIM_REF')::uuid, 'claim_fraud_indicator', 'DUPLICATE_CLAIM_REF', 'Duplicate claim reference', 2, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_indicator:SHORT_POLICY_TENURE')::uuid, 'claim_fraud_indicator', 'SHORT_POLICY_TENURE', 'Policy in force less than threshold', 3, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_indicator:FREQUENT_CLAIMS')::uuid, 'claim_fraud_indicator', 'FREQUENT_CLAIMS', 'Frequent claims on same member', 4, true, '{"source":"G-108"}'::jsonb),
    (md5('0296:claim_fraud_indicator:MISSING_DOCUMENTS')::uuid, 'claim_fraud_indicator', 'MISSING_DOCUMENTS', 'No supporting documents attached', 5, true, '{"source":"G-108"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
