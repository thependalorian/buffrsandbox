-- 0077_namfisa_sandbox_process.sql
-- sandbox-lifecycle-service. Models NAMFISA's seven-stage Regulatory Sandbox process
-- (NAMFISA Regulatory Sandbox Guidance Note, Microlending Cohort) as config and
-- evidence tables instead of free-form JSON:
--   Stage 1  application requirements (business plan items a-m, N$500 fee proof,
--            exit strategy, complaints process, consumer numbers)
--   Stage 2  regulator-specific selection rubric (5 requirements + 6 eligibility criteria)
--   Stage 3  testing agreement safeguards (period <= 2 years, consumer / value / volume
--            caps, disclosure, capital safeguard, KPIs, report cadence)
--   Stage 5/6 periodic and final progress reports with the 10 required contents
--   Stage 7  exit outcomes: apply for registration, or legislative review
-- Also moves lifecycle transitions into type_definition metadata (Wiebe: no fixed lists
-- in code) and adds the missing application_regulators review log.
-- Buffr captures the regulator's process; it never decides admission, success, or a licence.

-- 1. Lifecycle transitions as config (replaces VALID_TRANSITIONS in main.ts)
UPDATE type_definition SET metadata = metadata || '{"next":["SUBMITTED","WITHDRAWN"]}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'DRAFT';
UPDATE type_definition SET metadata = metadata || '{"next":["UNDER_REVIEW","WITHDRAWN"],"stage":1}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'SUBMITTED';
UPDATE type_definition SET metadata = metadata || '{"next":["SELECTED","REJECTED","WITHDRAWN"],"stage":2}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'UNDER_REVIEW';
UPDATE type_definition SET metadata = metadata || '{"next":["AGREEMENT","WITHDRAWN"],"stage":2}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'SELECTED';
UPDATE type_definition SET metadata = metadata || '{"next":["TESTING","WITHDRAWN"],"stage":3}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'AGREEMENT';
UPDATE type_definition SET metadata = metadata || '{"next":["REPORTING"],"stage":4}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'TESTING';
UPDATE type_definition SET metadata = metadata || '{"next":["EXITED"],"stage":6}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code = 'REPORTING';
UPDATE type_definition SET metadata = metadata || '{"next":[],"stage":7}'::jsonb
 WHERE domain = 'sandbox_application_status' AND code IN ('EXITED', 'REJECTED', 'WITHDRAWN');

-- 2. Catalogues
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    -- Stage 7 exit outcomes named in the Guidance Note
    ('b0000077-0001-4000-8000-000000000001', 'exit_onward_path', 'REGISTRATION_APPLICATION', 'Apply for registration (successful test)', 5, true,
     '{"regulator_code":"NAMFISA","source":"NAMFISA Sandbox Guidance Note, Stage 7"}'::jsonb),
    ('b0000077-0001-4000-8000-000000000002', 'exit_onward_path', 'LEGISLATIVE_REVIEW', 'Legislative review (innovation outside current law)', 6, true,
     '{"regulator_code":"NAMFISA","source":"NAMFISA Sandbox Guidance Note, Stage 7"}'::jsonb),

    -- Stage 1 application requirements (NAMFISA Guidance Note, "Information and Documents required")
    ('b0000077-0002-4000-8000-000000000001', 'sandbox_application_requirement', 'APPLICATION_FORM', 'Completed application form with annexures', 1, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000002', 'sandbox_application_requirement', 'BP_FINANCIAL_PROJECTIONS', 'Business plan (a): financial projections and viability', 2, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000003', 'sandbox_application_requirement', 'BP_PROBLEM_STATEMENT', 'Business plan (b): market problem and how it is addressed', 3, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000004', 'sandbox_application_requirement', 'BP_CONSUMER_BENEFITS', 'Business plan (c): potential benefits to consumers', 4, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000005', 'sandbox_application_requirement', 'BP_LEGISLATIVE_LIMITATIONS', 'Business plan (d): limitations in current legislation', 5, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000006', 'sandbox_application_requirement', 'BP_OBSTACLE_RESOLUTION', 'Business plan (e): how the obstacles will be overcome', 6, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000007', 'sandbox_application_requirement', 'BP_COMPARABLE_SERVICES', 'Business plan (f): comparable services already in the market', 7, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000008', 'sandbox_application_requirement', 'BP_CRITERIA_STATEMENT', 'Business plan (g): five requirements and six eligibility criteria addressed', 8, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-000000000009', 'sandbox_application_requirement', 'BP_READINESS_CONFIRMATION', 'Business plan (h): innovation fully developed and ready to test', 9, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-00000000000a', 'sandbox_application_requirement', 'FEE_PROOF', 'Business plan (i): proof of N$500 application fee', 10, true, '{"regulator_code":"NAMFISA","required":true,"fee_param":"application_fee_nad"}'::jsonb),
    ('b0000077-0002-4000-8000-00000000000b', 'sandbox_application_requirement', 'BP_CONSUMER_NUMBERS', 'Business plan (j): number of consumers needed for testing', 11, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-00000000000c', 'sandbox_application_requirement', 'BP_RISKS', 'Business plan (k): potential risks during testing', 12, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-00000000000d', 'sandbox_application_requirement', 'BP_SAFEGUARDS', 'Business plan (l): safeguards and risk mitigation', 13, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-00000000000e', 'sandbox_application_requirement', 'COMPLAINTS_PROCESS', 'Business plan (m): complaints resolution process', 14, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0002-4000-8000-00000000000f', 'sandbox_application_requirement', 'EXIT_STRATEGY', 'Exit strategy (wind-down if unsuccessful, deployment if successful)', 15, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),

    -- Requirement evidence status
    ('b0000077-0003-4000-8000-000000000001', 'sandbox_application_item_status', 'PROVIDED', 'Provided', 1, true, '{}'::jsonb),
    ('b0000077-0003-4000-8000-000000000002', 'sandbox_application_item_status', 'ACCEPTED', 'Accepted by case officer', 2, true, '{}'::jsonb),
    ('b0000077-0003-4000-8000-000000000003', 'sandbox_application_item_status', 'RETURNED', 'Returned for more information', 3, true, '{}'::jsonb),

    -- Stage 5 required progress report contents (Guidance Note items 1-10)
    ('b0000077-0004-4000-8000-000000000001', 'progress_report_section', 'KPI_PROGRESS', 'Progress on testing-agreement KPIs', 1, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000002', 'progress_report_section', 'MILESTONES_STATISTICS', 'Milestones and statistics relevant to testing', 2, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000003', 'progress_report_section', 'COMPLAINTS_MISCONDUCT', 'Consumer complaints, misconduct, other matters', 3, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000004', 'progress_report_section', 'PROPOSED_CHANGES', 'Proposed changes to organisation or business plan', 4, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000005', 'progress_report_section', 'EMERGING_RISKS', 'Emerging risks and safeguards implemented', 5, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000006', 'progress_report_section', 'RISKS_MATERIALISED', 'Risks from the testing agreement that materialised', 6, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000007', 'progress_report_section', 'MITIGATION_APPLIED', 'How safeguards and mitigation were implemented', 7, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000008', 'progress_report_section', 'CHALLENGES', 'Challenges in the testing environment and consumer impact', 8, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-000000000009', 'progress_report_section', 'RESOLUTIONS', 'How challenges were resolved', 9, true, '{"regulator_code":"NAMFISA","required":true}'::jsonb),
    ('b0000077-0004-4000-8000-00000000000a', 'progress_report_section', 'OTHER', 'Other matters for NAMFISA attention', 10, true, '{"regulator_code":"NAMFISA","required":false}'::jsonb),

    ('b0000077-0005-4000-8000-000000000001', 'progress_report_type', 'PERIODIC', 'Periodic progress report (Stage 5)', 1, true, '{}'::jsonb),
    ('b0000077-0005-4000-8000-000000000002', 'progress_report_type', 'FINAL', 'Final progress report (Stage 6)', 2, true, '{}'::jsonb),

    ('b0000077-0006-4000-8000-000000000001', 'progress_report_status', 'DUE', 'Due', 1, true, '{}'::jsonb),
    ('b0000077-0006-4000-8000-000000000002', 'progress_report_status', 'LATE', 'Late (past due, not submitted)', 2, true, '{}'::jsonb),
    ('b0000077-0006-4000-8000-000000000003', 'progress_report_status', 'SUBMITTED', 'Submitted', 3, true, '{}'::jsonb),
    ('b0000077-0006-4000-8000-000000000004', 'progress_report_status', 'RETURNED', 'Returned for revision', 4, true, '{}'::jsonb),
    ('b0000077-0006-4000-8000-000000000005', 'progress_report_status', 'ACCEPTED', 'Accepted by regulator', 5, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- 3. Regulator process parameters (versioned config, insert-only)
CREATE TABLE IF NOT EXISTS sandbox_process_parameters (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    regulator_code VARCHAR(32) NOT NULL,
    param_key VARCHAR(64) NOT NULL,
    value_numeric NUMERIC(15,4),
    value_text TEXT,
    source_reference VARCHAR(500) NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sandbox_process_parameters_lookup
    ON sandbox_process_parameters (org_id, regulator_code, param_key, effective_from DESC);

INSERT INTO sandbox_process_parameters (id, org_id, regulator_code, param_key, value_numeric, value_text, source_reference, effective_from) VALUES
    ('b0000077-0010-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'NAMFISA', 'max_testing_months', 24, NULL,
     'NAMFISA Sandbox Guidance Note, Stage 3: testing period should not be longer than two years', '2024-01-01'),
    ('b0000077-0010-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'NAMFISA', 'application_fee_nad', 500, NULL,
     'NAMFISA Sandbox Guidance Note, Stage 1: non-refundable application fee of N$500', '2024-01-01'),
    ('b0000077-0010-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'NAMFISA', 'default_report_frequency_days', 90, NULL,
     'Sandbox default only: the Guidance Note leaves report frequency to the Testing Agreement', '2024-01-01')
ON CONFLICT (id) DO NOTHING;

-- 4. Stage 1 evidence per requirement
CREATE TABLE IF NOT EXISTS sandbox_application_items (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    requirement_code VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PROVIDED',
    storage_uri TEXT,
    content_sha256 CHAR(64),
    note TEXT,
    provided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_sandbox_application_items_app_req UNIQUE (application_id, requirement_code)
);
CREATE INDEX IF NOT EXISTS idx_sandbox_application_items_app
    ON sandbox_application_items (org_id, application_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS sandbox_application_item_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    item_id VARCHAR(36) NOT NULL REFERENCES sandbox_application_items(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sandbox_application_item_status_log_item
    ON sandbox_application_item_status_log (org_id, item_id, changed_at DESC);

-- 5. Stage 2: regulator-specific rubric (advisory only)
ALTER TABLE eligibility_rubric_configs ADD COLUMN IF NOT EXISTS regulator_code VARCHAR(32);

INSERT INTO eligibility_rubric_configs (id, org_id, name, jurisdiction, regulator_code, weights, pass_threshold, min_dimension, metadata) VALUES
    ('b0000077-0011-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
     'NAMFISA Regulatory Sandbox: five requirements and six eligibility criteria', 'NA', 'NAMFISA',
     '{"req_duration":8,"req_complexity":8,"req_liquidity":8,"req_reversibility":8,"req_consumer_profile":8,
       "elig_innovation":10,"elig_consumer_benefit":10,"elig_capacity_and_fee":10,"elig_legislative_limitation":10,
       "elig_consumer_numbers":10,"elig_regulator_insight":10}'::jsonb,
     70.00, 40.00,
     '{"source":"NAMFISA Sandbox Guidance Note, Stage 2 Tables 1 and 2","advisory_only":true,
       "dimensions":{
         "req_duration":"Maturity of the innovation is not long-term",
         "req_complexity":"Business model is not complex",
         "req_liquidity":"Not illiquid if it has to be dissolved",
         "req_reversibility":"Can be reversed if discontinued or amended",
         "req_consumer_profile":"Targeted at and suitable for defined consumer groups",
         "elig_innovation":"Innovation Test: new, or a substantial improvement",
         "elig_consumer_benefit":"Net Public Benefit Test",
         "elig_capacity_and_fee":"Capacity to begin testing; N$500 fee paid",
         "elig_legislative_limitation":"Legislative limitation identified",
         "elig_consumer_numbers":"Number of consumers needed stated",
         "elig_regulator_insight":"Provides insight to the regulator"}}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 6. Stage 3: testing agreement safeguards (additive columns)
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS regulator_code VARCHAR(32);
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS total_value_cap NUMERIC(15,2);
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS txn_volume_cap INT;
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS report_frequency_days INT;
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS kpis JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS capital_safeguard_amount NUMERIC(15,2);
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS disclosure_confirmed_at TIMESTAMPTZ;
ALTER TABLE testing_agreements ADD COLUMN IF NOT EXISTS participant_consent_count INT NOT NULL DEFAULT 0;

-- 7. Stages 5-6: progress reports
CREATE TABLE IF NOT EXISTS sandbox_progress_reports (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_id VARCHAR(36) NOT NULL REFERENCES sandbox_applications(id),
    regulator_code VARCHAR(32),
    report_type_code VARCHAR(32) NOT NULL DEFAULT 'PERIODIC',
    status VARCHAR(32) NOT NULL DEFAULT 'DUE',
    period_start DATE,
    period_end DATE,
    due_at TIMESTAMPTZ NOT NULL,
    submitted_at TIMESTAMPTZ,
    sections JSONB NOT NULL DEFAULT '{}'::jsonb,
    kpi_results JSONB NOT NULL DEFAULT '[]'::jsonb,
    complaints_count INT,
    reviewer_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_sandbox_progress_reports_app
    ON sandbox_progress_reports (org_id, application_id, due_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sandbox_progress_reports_status
    ON sandbox_progress_reports (org_id, status, due_at) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS sandbox_progress_report_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    report_id VARCHAR(36) NOT NULL REFERENCES sandbox_progress_reports(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sandbox_progress_report_status_log_report
    ON sandbox_progress_report_status_log (org_id, report_id, changed_at DESC);

-- 8. application_regulators review decisions were overwritten in place; keep an
--    immutable log from now on (Wiebe: every stateful table has a status log).
CREATE TABLE IF NOT EXISTS application_regulator_review_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    application_regulator_id VARCHAR(36) NOT NULL REFERENCES application_regulators(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_application_regulator_review_log_assignment
    ON application_regulator_review_log (org_id, application_regulator_id, changed_at DESC);
