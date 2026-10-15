-- 0030_nps_fmi_regulatory.sql
-- PSD-6/8/9/11/13 sandbox artefacts. Owned by regulator-workflow-service.
-- Canon: buffr-intelligence/docs/regulatory.md — never auto-licence.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0116-4000-8000-000000000001', 'fmi_authorisation_status', 'DRAFT', 'Draft application', 1, true, '{"psd":"PSD-6"}'::jsonb),
    ('b0000001-0116-4000-8000-000000000002', 'fmi_authorisation_status', 'SUBMITTED', 'Submitted to BoN', 2, true, '{"psd":"PSD-6"}'::jsonb),
    ('b0000001-0116-4000-8000-000000000003', 'fmi_authorisation_status', 'UNDER_REVIEW', 'Under review', 3, true, '{"psd":"PSD-6"}'::jsonb),
    ('b0000001-0116-4000-8000-000000000004', 'fmi_authorisation_status', 'APPROVED_SANDBOX', 'Sandbox-approved (not a live licence)', 4, true, '{"psd":"PSD-6","auto_licence":false}'::jsonb),
    ('b0000001-0116-4000-8000-000000000005', 'fmi_authorisation_status', 'REJECTED', 'Rejected', 5, true, '{"psd":"PSD-6"}'::jsonb),
    ('b0000001-0117-4000-8000-000000000001', 'fmi_designation_status', 'CANDIDATE', 'Designation candidate', 1, true, '{"psd":"PSD-13"}'::jsonb),
    ('b0000001-0117-4000-8000-000000000002', 'fmi_designation_status', 'DESIGNATED_SANDBOX', 'Sandbox SIS designation (config only)', 2, true, '{"psd":"PSD-13","auto_licence":false}'::jsonb),
    ('b0000001-0117-4000-8000-000000000003', 'fmi_designation_status', 'REVOKED', 'Revoked', 3, true, '{"psd":"PSD-13"}'::jsonb),
    ('b0000001-0118-4000-8000-000000000001', 'fmi_system_code', 'NAMCLEAR', 'Namclear ACH', 1, true, '{}'::jsonb),
    ('b0000001-0118-4000-8000-000000000002', 'fmi_system_code', 'NISS', 'Namibia Interbank Settlement System', 2, true, '{}'::jsonb),
    ('b0000001-0118-4000-8000-000000000003', 'fmi_system_code', 'IPS', 'Domestic Instant Payment System', 3, true, '{}'::jsonb),
    ('b0000001-0118-4000-8000-000000000004', 'fmi_system_code', 'SADC_RTGS', 'SADC-RTGS', 4, true, '{}'::jsonb),
    ('b0000001-0119-4000-8000-000000000001', 'fmi_penalty_status', 'ISSUED', 'Penalty notice issued', 1, true, '{"psd":"PSD-8"}'::jsonb),
    ('b0000001-0119-4000-8000-000000000002', 'fmi_penalty_status', 'PAID', 'Paid / closed', 2, true, '{"psd":"PSD-8"}'::jsonb),
    ('b0000001-0119-4000-8000-000000000003', 'fmi_penalty_status', 'WAIVED', 'Waived', 3, true, '{"psd":"PSD-8"}'::jsonb),
    ('b0000001-0120-4000-8000-000000000001', 'ips_interchange', 'INSTANT_DEFAULT', 'Default instant payment interchange stub', 1, true, '{"psd":"PSD-11","amount":"0.00","fidelity":"Synthetic"}'::jsonb),
    ('b0000001-0120-4000-8000-000000000002', 'ips_interchange', 'CARD_DEFAULT', 'Default card interchange stub', 2, true, '{"psd":"PSD-11","fidelity":"Synthetic"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS fmi_authorisation_applications (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    applicant_name VARCHAR(200) NOT NULL,
    system_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fmi_authorisation_application_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES fmi_authorisation_applications(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fmi_designations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    system_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'CANDIDATE',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fmi_designation_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    designation_id VARCHAR(36) NOT NULL REFERENCES fmi_designations(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fmi_penalty_notices (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    subject_name VARCHAR(200) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ISSUED',
    amount NUMERIC(15,2),
    currency_code CHAR(3) DEFAULT 'NAD',
    body TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fmi_eft_conduct_attestations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    attested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{"psd":"PSD-9"}'::jsonb,
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fmi_stp_attestations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    participant_code VARCHAR(32) NOT NULL,
    attested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{"note":"operational_stp_not_psd8"}'::jsonb,
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS fmi_pfmi_self_assessments (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    system_code VARCHAR(32) NOT NULL,
    title VARCHAR(200) NOT NULL,
    hitl_published BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

-- Sandbox SIS config seeds (not live designations)
INSERT INTO fmi_designations (id, org_id, system_code, status, metadata) VALUES
    ('c6000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'NAMCLEAR', 'DESIGNATED_SANDBOX',
     '{"fidelity":"sandbox_config","note":"Mirrors real SIS posture; not a BoN designation"}'::jsonb),
    ('c6000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'NISS', 'DESIGNATED_SANDBOX',
     '{"fidelity":"sandbox_config","note":"Mirrors real SIS posture; not a BoN designation"}'::jsonb),
    ('c6000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'IPS', 'CANDIDATE',
     '{"fidelity":"sandbox_config"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
