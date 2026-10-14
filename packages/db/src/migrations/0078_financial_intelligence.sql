-- 0078_financial_intelligence.sql
-- financial-intelligence-service (fi_*). Sandbox SupTech / RegTech for AML/CFT reporting:
--   * sanctions screening against a SYNTHETIC fixture list (never a real UN / national list)
--   * suspicious transaction report (STR) drafts built from escalated AML cases in risk-service,
--     with human review before a SIMULATED submission.
-- Nothing here files with the Financial Intelligence Centre. The Financial Intelligence Act,
-- 2012 text was not in the sandbox corpus when this was built, so no section numbers are cited
-- and the export field mapping is marked "to be confirmed against FIC reporting guidance".
-- Tipping-off: report reads are restricted to regulator / platform-admin sessions (see service).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000078-0001-4000-8000-000000000001', 'fi_screening_status', 'CLEAR', 'Clear (no match)', 1, true, '{}'::jsonb),
    ('b0000078-0001-4000-8000-000000000002', 'fi_screening_status', 'POTENTIAL_MATCH', 'Potential match (review)', 2, true, '{}'::jsonb),
    ('b0000078-0001-4000-8000-000000000003', 'fi_screening_status', 'CONFIRMED_MATCH', 'Confirmed match', 3, true, '{}'::jsonb),
    ('b0000078-0001-4000-8000-000000000004', 'fi_screening_status', 'FALSE_POSITIVE', 'False positive', 4, true, '{}'::jsonb),

    ('b0000078-0002-4000-8000-000000000001', 'fi_str_status', 'DRAFT', 'Draft', 1, true, '{"next":["READY","WITHDRAWN"]}'::jsonb),
    ('b0000078-0002-4000-8000-000000000002', 'fi_str_status', 'READY', 'Ready for review', 2, true, '{"next":["HITL_APPROVED","DRAFT","WITHDRAWN"]}'::jsonb),
    ('b0000078-0002-4000-8000-000000000003', 'fi_str_status', 'HITL_APPROVED', 'Approved by reviewer', 3, true, '{"next":["SUBMITTED_SIMULATED","WITHDRAWN"]}'::jsonb),
    ('b0000078-0002-4000-8000-000000000004', 'fi_str_status', 'SUBMITTED_SIMULATED', 'Submitted (simulation only)', 4, true, '{"next":[]}'::jsonb),
    ('b0000078-0002-4000-8000-000000000005', 'fi_str_status', 'WITHDRAWN', 'Withdrawn', 5, true, '{"next":[]}'::jsonb),

    ('b0000078-0003-4000-8000-000000000001', 'fi_str_ground', 'STRUCTURING', 'Structuring below thresholds', 1, true, '{}'::jsonb),
    ('b0000078-0003-4000-8000-000000000002', 'fi_str_ground', 'UNEXPLAINED_THIRD_PARTY_FUNDS', 'Repayments from unexplained third-party accounts', 2, true, '{}'::jsonb),
    ('b0000078-0003-4000-8000-000000000003', 'fi_str_ground', 'PROFILE_INCONSISTENT', 'Activity inconsistent with customer profile', 3, true, '{}'::jsonb),
    ('b0000078-0003-4000-8000-000000000004', 'fi_str_ground', 'SANCTIONS_CONCERN', 'Sanctions screening concern', 4, true, '{}'::jsonb),
    ('b0000078-0003-4000-8000-000000000005', 'fi_str_ground', 'CIRCULAR_FLOWS', 'Circular charges and refunds', 5, true, '{}'::jsonb),
    ('b0000078-0003-4000-8000-000000000006', 'fi_str_ground', 'OTHER', 'Other (explain in narrative)', 6, true, '{}'::jsonb),

    ('b0000078-0004-4000-8000-000000000001', 'fi_list_source', 'SYNTHETIC_FIXTURE', 'Synthetic sandbox fixture list', 1, true,
     '{"note":"Invented names for testing only. Not derived from any real sanctions list."}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- Synthetic fixture list (config). Names are invented for testing.
CREATE TABLE IF NOT EXISTS fi_sanctions_list_entries (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    list_source_code VARCHAR(32) NOT NULL DEFAULT 'SYNTHETIC_FIXTURE',
    full_name VARCHAR(300) NOT NULL,
    normalised_name VARCHAR(300) NOT NULL,
    aliases JSONB NOT NULL DEFAULT '[]'::jsonb,
    entry_type_code VARCHAR(32) NOT NULL DEFAULT 'PERSON',
    listed_on DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_fi_sanctions_list_entries_name
    ON fi_sanctions_list_entries (org_id, normalised_name) WHERE deleted_at IS NULL;

INSERT INTO fi_sanctions_list_entries (id, org_id, list_source_code, full_name, normalised_name, aliases, entry_type_code, listed_on) VALUES
    ('b0000078-0010-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'SYNTHETIC_FIXTURE',
     'Sandbox Fixture Person Alpha', 'sandbox fixture person alpha', '["S. F. Alpha","Fixture Alpha"]'::jsonb, 'PERSON', '2026-01-01'),
    ('b0000078-0010-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'SYNTHETIC_FIXTURE',
     'Sandbox Fixture Trading Beta CC', 'sandbox fixture trading beta cc', '["Fixture Beta Trading"]'::jsonb, 'ENTITY', '2026-01-01'),
    ('b0000078-0010-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'SYNTHETIC_FIXTURE',
     'Sandbox Fixture Person Gamma', 'sandbox fixture person gamma', '[]'::jsonb, 'PERSON', '2026-01-01')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS fi_sanctions_screenings (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    subject_ref VARCHAR(128) NOT NULL,
    screened_name VARCHAR(300) NOT NULL,
    normalised_name VARCHAR(300) NOT NULL,
    status VARCHAR(32) NOT NULL,
    matched_entry_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    match_basis VARCHAR(64),
    list_source_code VARCHAR(32) NOT NULL DEFAULT 'SYNTHETIC_FIXTURE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_fi_sanctions_screenings_org
    ON fi_sanctions_screenings (org_id, status, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS fi_sanctions_screening_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    screening_id VARCHAR(36) NOT NULL REFERENCES fi_sanctions_screenings(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fi_sanctions_screening_status_log
    ON fi_sanctions_screening_status_log (org_id, screening_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS fi_str_reports (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    risk_case_id VARCHAR(36),
    subject_ref VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    ground_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
    narrative TEXT,
    transactions JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_amount NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    field_mapping_version VARCHAR(64) NOT NULL DEFAULT 'sandbox-0.1-unconfirmed',
    simulated_reference VARCHAR(64),
    reviewed_by_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_fi_str_reports_org_status
    ON fi_str_reports (org_id, status, created_at DESC) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_fi_str_reports_case
    ON fi_str_reports (org_id, risk_case_id) WHERE risk_case_id IS NOT NULL AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS fi_str_report_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    report_id VARCHAR(36) NOT NULL REFERENCES fi_str_reports(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fi_str_report_status_log
    ON fi_str_report_status_log (org_id, report_id, changed_at DESC);

-- risk-service: case transitions become config (was a hard-coded list in main.ts)
UPDATE type_definition SET metadata = metadata || '{"next":["IN_REVIEW","ESCALATED","CLOSED","FALSE_POSITIVE"]}'::jsonb
 WHERE domain = 'risk_case_status' AND code = 'OPEN';
UPDATE type_definition SET metadata = metadata || '{"next":["ESCALATED","CLOSED","FALSE_POSITIVE"]}'::jsonb
 WHERE domain = 'risk_case_status' AND code = 'IN_REVIEW';
UPDATE type_definition SET metadata = metadata || '{"next":["IN_REVIEW","CLOSED"]}'::jsonb
 WHERE domain = 'risk_case_status' AND code = 'ESCALATED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb
 WHERE domain = 'risk_case_status' AND code IN ('CLOSED', 'FALSE_POSITIVE');
