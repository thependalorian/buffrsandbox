-- Impairment assessment (G-104). Synthetic simulation only.
-- Owned by health-data-service. Rollback: drop tables in reverse order; delete type_definition rows with domain = adl_item.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0289:adl_item:BATHING')::uuid, 'adl_item', 'BATHING', 'Bathing', 1, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:DRESSING')::uuid, 'adl_item', 'DRESSING', 'Dressing', 2, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:TOILETING')::uuid, 'adl_item', 'TOILETING', 'Toileting', 3, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:TRANSFERRING')::uuid, 'adl_item', 'TRANSFERRING', 'Transferring', 4, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:CONTINENCE')::uuid, 'adl_item', 'CONTINENCE', 'Continence', 5, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:FEEDING')::uuid, 'adl_item', 'FEEDING', 'Feeding', 6, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:MOBILITY')::uuid, 'adl_item', 'MOBILITY', 'Mobility', 7, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:COMMUNICATION')::uuid, 'adl_item', 'COMMUNICATION', 'Communication', 8, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:COGNITION')::uuid, 'adl_item', 'COGNITION', 'Cognition', 9, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:VISION')::uuid, 'adl_item', 'VISION', 'Vision', 10, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:HEARING')::uuid, 'adl_item', 'HEARING', 'Hearing', 11, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:UPPER_LIMB')::uuid, 'adl_item', 'UPPER_LIMB', 'Upper limb function', 12, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:LOWER_LIMB')::uuid, 'adl_item', 'LOWER_LIMB', 'Lower limb function', 13, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:adl_item:SPINE')::uuid, 'adl_item', 'SPINE', 'Spine function', 14, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:impairment_level:MINIMAL')::uuid, 'impairment_level', 'MINIMAL', 'Minimal impairment', 1, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:impairment_level:MILD')::uuid, 'impairment_level', 'MILD', 'Mild impairment', 2, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:impairment_level:MODERATE')::uuid, 'impairment_level', 'MODERATE', 'Moderate impairment', 3, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:impairment_level:SEVERE')::uuid, 'impairment_level', 'SEVERE', 'Severe impairment', 4, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0289:impairment_level:TOTAL')::uuid, 'impairment_level', 'TOTAL', 'Total impairment', 5, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE insurance_impairment_assessments (
    id                    UUID PRIMARY KEY,
    org_id                UUID NOT NULL REFERENCES organizations (org_id),
    assessment_ref        VARCHAR(40) NOT NULL,
    insured_member_ref    VARCHAR(80) NOT NULL,
    impairment_type_code   VARCHAR(64) NOT NULL,
    adl_scale_code        VARCHAR(64) NOT NULL,
    assessment_date       DATE NOT NULL,
    assessor_practitioner_id UUID REFERENCES health_practitioners (id),
    total_adl_score       INTEGER NOT NULL DEFAULT 0,
    impairment_level_code VARCHAR(64),
    outcome_summary        TEXT,
    status                VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_by_user_id    UUID REFERENCES users (id),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at            TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_insurance_impairment_assessments_org_ref ON insurance_impairment_assessments (org_id, assessment_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_impairment_assessments_org_status ON insurance_impairment_assessments (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_insurance_impairment_assessments_org_member ON insurance_impairment_assessments (org_id, insured_member_ref) WHERE deleted_at IS NULL;

CREATE TABLE insurance_impairment_assessment_status_log (
    status_log_id              UUID PRIMARY KEY,
    org_id                     UUID NOT NULL REFERENCES organizations (org_id),
    insurance_impairment_assessment_id UUID NOT NULL REFERENCES insurance_impairment_assessments (id),
    old_status                 VARCHAR(50),
    new_status                 VARCHAR(50) NOT NULL,
    reason                     TEXT,
    changed_by_user_id         UUID REFERENCES users (id),
    changed_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_insurance_impairment_assessment_status_log_org_parent ON insurance_impairment_assessment_status_log (org_id, insurance_impairment_assessment_id, changed_at);

CREATE TABLE insurance_impairment_adl_scores (
    id                            UUID PRIMARY KEY,
    org_id                        UUID NOT NULL REFERENCES organizations (org_id),
    insurance_impairment_assessment_id UUID NOT NULL REFERENCES insurance_impairment_assessments (id),
    adl_item_code                 VARCHAR(64) NOT NULL,
    score                         INTEGER NOT NULL,
    notes                         TEXT,
    assessed_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by_user_id            UUID REFERENCES users (id),
    created_at                    TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at                    TIMESTAMPTZ
);
CREATE INDEX idx_insurance_impairment_adl_scores_org_assessment ON insurance_impairment_adl_scores (org_id, insurance_impairment_assessment_id) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_insurance_impairment_adl_scores_item ON insurance_impairment_adl_scores (org_id, insurance_impairment_assessment_id, adl_item_code) WHERE deleted_at IS NULL;