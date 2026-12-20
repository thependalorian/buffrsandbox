-- Innovator legal-form profile (G-056): structured reporting attributes on the single INNOVATOR org type.
-- One profile per organisation. Status ACTIVE is required before a sandbox application can be SUBMITTED.
-- Rollback: DROP TABLE innovator_profile_status_log; DROP TABLE innovator_profile;
--   DELETE FROM type_definition WHERE domain IN ('innovator_legal_form','innovator_profile_status');

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000173-0001-4000-8000-000000000001', 'innovator_legal_form', 'INDIVIDUAL', 'Individual', 1, true),
    ('b0000173-0002-4000-8000-000000000001', 'innovator_legal_form', 'STARTUP', 'Startup', 2, true),
    ('b0000173-0003-4000-8000-000000000001', 'innovator_legal_form', 'REGISTERED_COMPANY', 'Registered company', 3, true),
    ('b0000173-0010-4000-8000-000000000001', 'innovator_profile_status', 'DRAFT', 'Draft', 1, true),
    ('b0000173-0011-4000-8000-000000000001', 'innovator_profile_status', 'ACTIVE', 'Active', 2, true)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE innovator_profile (
    id                         UUID PRIMARY KEY,
    org_id                     UUID NOT NULL REFERENCES organizations (org_id),
    legal_form                 VARCHAR(32) NOT NULL,
    status                     VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    registration_number        VARCHAR(128),
    registering_authority      VARCHAR(200),
    country_code               CHAR(2),
    sector                     VARCHAR(128),
    stage                      VARCHAR(64),
    contact_name               VARCHAR(200),
    contact_email              VARCHAR(320),
    contact_phone              VARCHAR(64),
    pep_flag                   BOOLEAN NOT NULL DEFAULT false,
    beneficial_owner_declared  BOOLEAN NOT NULL DEFAULT false,
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at                 TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_innovator_profile_org_active
    ON innovator_profile (org_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_innovator_profile_org_status
    ON innovator_profile (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_innovator_profile_org_legal_form
    ON innovator_profile (org_id, legal_form) WHERE deleted_at IS NULL;

CREATE TABLE innovator_profile_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    profile_id         UUID NOT NULL REFERENCES innovator_profile (id),
    old_status         VARCHAR(32),
    new_status         VARCHAR(32) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_innovator_profile_status_log_org_parent
    ON innovator_profile_status_log (org_id, profile_id, changed_at);
