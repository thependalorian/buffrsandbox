-- 0080_regulatory_corpus_and_mou_commitments.sql
-- (a) buffr-reglens-service: a citable regulatory corpus (instruments + provisions) so RegLens
--     findings and policy-service rule citations resolve to primary text. Seeded ONLY with
--     documents read in full for this build; each carries the sha256 of the file read.
--     Short verbatim excerpts only; not a full-text copy.
-- (b) buffr-reglens-service: status log for finding HITL decisions (was overwritten in place).
-- (c) regulator-workflow-service: MoU commitments + implementation status, so MoU
--     implementation can be measured per MoU (CRAN ISBP 2023-2026 KPI: "Percentage
--     implementation of MoUs in areas of collaboration - to be measured per MoU", baseline 30%,
--     target 100%). Seed statuses are NOT_STARTED: the sandbox does not know real progress; the
--     regulators record it.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000080-0001-4000-8000-000000000001', 'regulatory_instrument_type', 'ACT', 'Act of Parliament', 1, true, '{}'::jsonb),
    ('b0000080-0001-4000-8000-000000000002', 'regulatory_instrument_type', 'GENERAL_NOTICE', 'General Notice (determination)', 2, true, '{}'::jsonb),
    ('b0000080-0001-4000-8000-000000000003', 'regulatory_instrument_type', 'REGULATION', 'Regulations', 3, true, '{}'::jsonb),
    ('b0000080-0001-4000-8000-000000000004', 'regulatory_instrument_type', 'STANDARD', 'Standard', 4, true, '{}'::jsonb),
    ('b0000080-0001-4000-8000-000000000005', 'regulatory_instrument_type', 'DRAFT_STANDARD', 'Draft standard (not in force)', 5, true, '{}'::jsonb),
    ('b0000080-0001-4000-8000-000000000006', 'regulatory_instrument_type', 'GUIDANCE', 'Guidance note', 6, true, '{}'::jsonb),
    ('b0000080-0001-4000-8000-000000000007', 'regulatory_instrument_type', 'STRATEGIC_PLAN', 'Regulator strategic plan', 7, true, '{}'::jsonb),

    ('b0000080-0002-4000-8000-000000000001', 'regulator_mou_commitment_status', 'NOT_STARTED', 'Not started / not recorded', 1, true, '{"counts_toward_total":true}'::jsonb),
    ('b0000080-0002-4000-8000-000000000002', 'regulator_mou_commitment_status', 'IN_PROGRESS', 'In progress', 2, true, '{"counts_toward_total":true}'::jsonb),
    ('b0000080-0002-4000-8000-000000000003', 'regulator_mou_commitment_status', 'IMPLEMENTED', 'Implemented', 3, true, '{"counts_toward_total":true,"implemented":true}'::jsonb),
    ('b0000080-0002-4000-8000-000000000004', 'regulator_mou_commitment_status', 'NOT_APPLICABLE', 'Not applicable', 4, true, '{"counts_toward_total":false}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- (a) Corpus
CREATE TABLE IF NOT EXISTS buffr_reglens_instruments (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    code VARCHAR(64) NOT NULL,
    title VARCHAR(500) NOT NULL,
    issuer_code VARCHAR(32) NOT NULL,
    instrument_type_code VARCHAR(32) NOT NULL,
    gazette_reference VARCHAR(200),
    effective_date DATE,
    in_force BOOLEAN NOT NULL DEFAULT true,
    source_file_sha256 CHAR(64),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_buffr_reglens_instruments_org_code UNIQUE (org_id, code)
);
CREATE INDEX IF NOT EXISTS idx_buffr_reglens_instruments_issuer
    ON buffr_reglens_instruments (org_id, issuer_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS buffr_reglens_provisions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    instrument_id VARCHAR(36) NOT NULL REFERENCES buffr_reglens_instruments(id),
    citation_code VARCHAR(96) NOT NULL,
    provision_ref VARCHAR(64) NOT NULL,
    summary TEXT NOT NULL,
    verbatim_excerpt TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_buffr_reglens_provisions_org_citation UNIQUE (org_id, citation_code)
);
CREATE INDEX IF NOT EXISTS idx_buffr_reglens_provisions_instrument
    ON buffr_reglens_provisions (org_id, instrument_id) WHERE deleted_at IS NULL;

INSERT INTO buffr_reglens_instruments
    (id, org_id, code, title, issuer_code, instrument_type_code, gazette_reference, effective_date, in_force, source_file_sha256, note)
VALUES
    ('b0000080-0010-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'MLA-2018',
     'Microlending Act, 2018 (Act No. 7 of 2018)', 'PARLIAMENT', 'ACT',
     'Government Gazette 6664, 31 July 2018 (GN 153)', '2018-10-15', true,
     '0d5dd49070b60ea1a8f179049a31899c599983c9e0c9ea13fdf3b8aa92db15de',
     'Commencement 15 October 2018 (GN 261 of 2018, Gazette 6736). "day" means a business day (s1).'),
    ('b0000080-0010-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'GN-571-2018',
     'Determination of maximum finance charge rates chargeable in connection with microlending transactions: Usury Act, 1968',
     'NAMFISA_REGISTRAR', 'GENERAL_NOTICE', 'Government Gazette 6736, 15 October 2018 (General Notice 571)', '2018-10-15', true,
     'c72cf912da919e6b4badd859644173c93f4bc4d5ae3f095f04d9e2d9260be996', 'Issued under Usury Act s2C. Same gazette as GN 263 and GN 572.'),
    ('b0000080-0010-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'GN-572-2018',
     'Determination of maximum finance charge rates: money lending, credit and leasing transactions: Usury Act, 1968',
     'NAMFISA_REGISTRAR', 'GENERAL_NOTICE', 'Government Gazette 6736, 15 October 2018 (General Notice 572)', '2018-10-15', true,
     'c72cf912da919e6b4badd859644173c93f4bc4d5ae3f095f04d9e2d9260be996', 'Applies to Usury Act transactions outside the microlending definition.'),
    ('b0000080-0010-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'GN-263-2018',
     'Regulations relating to maximum penalty interest chargeable by microlenders in event of default by borrowers',
     'MINISTER_FINANCE', 'REGULATION', 'Government Gazette 6736, 15 October 2018 (Government Notice 263)', '2018-10-15', true,
     'c72cf912da919e6b4badd859644173c93f4bc4d5ae3f095f04d9e2d9260be996', 'Made under Microlending Act s36(1)(e).'),
    ('b0000080-0010-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'ML-S-6-2023',
     'Standard ML.S.6: form and manner of the application for renewal of registration as a microlender',
     'NAMFISA', 'STANDARD', 'Government Gazette 8133, 17 July 2023 (General Notice 399)', '2023-07-17', true,
     'b0842691cb291a7083f07d2424ead01539d513f09aba56e4602e392399aab166', 'Revokes the ML.S.6 published 14 May 2021.'),
    ('b0000080-0010-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'NAMFISA-SANDBOX-GN',
     'NAMFISA Regulatory Sandbox Guidance Note: Microlending Cohort', 'NAMFISA', 'GUIDANCE', NULL, NULL, true,
     'ba262369faeae36b965c622986c222a2bbcaa1409db8284713b35262232fd6a8', 'Seven stages from application to exit.'),
    ('b0000080-0010-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'GEN-S-10-10-DRAFT',
     'Draft Standard GEN.S.10.10: outsourcing of functions and responsibilities by financial institutions and financial intermediaries (FIMA 2021)',
     'NAMFISA', 'DRAFT_STANDARD', 'Government Gazette 8347, 16 April 2024 (General Notice 162)', NULL, false,
     'c59af7d5f395921b533dbf76c696c43f4be1a46c48afafd320e4814174316042',
     'Draft for comment, not in force. Its schedule of non-outsourceable functions does not list microlenders.'),
    ('b0000080-0010-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'CRAN-ISBP-2023-2026',
     'CRAN Integrated Strategic Business Plan, 1 April 2023 to 31 March 2026', 'CRAN', 'STRATEGIC_PLAN', NULL, '2023-04-01', true,
     '3d78dbfec1ce2173f520487787dd5c1e175d3aae81e6f09c1157f48136db6434',
     'Does not mention a regulatory or ICT sandbox. Claims of a planned CRAN ICT sandbox need a separate CRAN source.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO buffr_reglens_provisions (id, org_id, instrument_id, citation_code, provision_ref, summary, verbatim_excerpt) VALUES
    ('b0000080-0020-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s1-microlending-transaction', 's1', 'A microlending transaction is a loan of at most N$100,000 repaid within 60 months.',
     'the loan amount does not exceed the amount of N$100 000 ... within 60 months'),
    ('b0000080-0020-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s1-finance-charges', 's1', 'Finance charges are everything the borrower owes beyond the principal debt, with narrow exclusions.',
     'the total of any valuable consideration a borrower owes to a microlender in terms of a microlending transaction, which does not form part of the principal debt'),
    ('b0000080-0020-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s1-day', 's1', 'Statutory periods in the Act count business days.',
     'means any day except a Saturday, Sunday or public holiday'),
    ('b0000080-0020-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s3', 's3', 'Conducting microlending business without registration is an offence (fine up to N$500,000, up to 5 years, or both).',
     'A person may not conduct the business of a microlender unless that person'),
    ('b0000080-0020-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s22', 's22(1)', 'Finance charges may not exceed the percentage determined by the Registrar under the Usury Act.',
     'at a rate greater than the percentage determined by the Registrar in terms of the Usury Act'),
    ('b0000080-0020-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s23-1-b', 's23(1)(b)', 'No loan without an affordability assessment that clearly demonstrates ability to service it.',
     'clearly demonstrates the ability of the loan applicant or borrower to service the loan'),
    ('b0000080-0020-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s24-4-a', 's24(4)(a)', 'Credit check through a registered credit bureau and an affordability assessment before concluding.',
     'perform a credit check through a registered credit bureau'),
    ('b0000080-0020-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s24-9', 's24(9)', 'At least 28 (business) days notice before adverse information is sent to a credit bureau.',
     'at least 28 days before the microlender forwards any adverse information on the borrower to a credit bureau'),
    ('b0000080-0020-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s25-1', 's25(1)', 'No fee may be charged when no microlending transaction is concluded.',
     'may not charge any fee to be paid by the loan applicant in circumstances where a microlending transaction is not concluded'),
    ('b0000080-0020-4000-8000-00000000000a', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s25-2', 's25(2)', 'Early settlement without penalty; only pro-rata finance charges.',
     'only stipulate for, demand or receive from the borrower pro rata finance charges'),
    ('b0000080-0020-4000-8000-00000000000b', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000001',
     'MLA-2018-s26', 's26(1)', 'Cooling-off: the borrower may terminate within three (business) days of signing.',
     'within a period of three days after the signing of the agreement'),
    ('b0000080-0020-4000-8000-00000000000c', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000002',
     'GN-571-2018-p2a', 'para 2(a)', 'Repaid within five months: finance charges at most 30% of principal debt in total.',
     'the rate of the finance charges may not in total be greater than 30 percent of the principal debt'),
    ('b0000080-0020-4000-8000-00000000000d', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000002',
     'GN-571-2018-p2b', 'para 2(b)', 'Repaid over more than five months: at most two times the prime rate per year.',
     'two times the prime rate per year'),
    ('b0000080-0020-4000-8000-00000000000e', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000003',
     'GN-572-2018-p2', 'para 2', 'Money lending, credit and leasing transactions under the Usury Act: at most 1.6 times prime per year.',
     'may not be greater than 1.6 times the prime rate'),
    ('b0000080-0020-4000-8000-00000000000f', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000004',
     'GN-263-2018-r2', 'reg 2', 'Penalty interest on default: at most 5% per month on the arrear instalment, for at most three months.',
     'in excess of five percent per month on the arrear instalment'),
    ('b0000080-0020-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000005',
     'ML-S-6-2023-renewal-fee', 'para 3(2)(b)', 'Renewal application carries a non-refundable N$500 fee and is filed on NAMFISA ERS.',
     'non-refundable renewal fee of N$500.00'),
    ('b0000080-0020-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000005',
     'ML-S-6-2023-branch-definition', 'para 1(1)(b)', 'Any premises where loan applications are taken counts as a microlending branch.',
     'includes any premises at which a microlender allows for loan applications to be made or submitted'),
    ('b0000080-0020-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000006',
     'NAMFISA-SANDBOX-stage1-fee', 'Stage 1', 'Sandbox application requires a non-refundable N$500 fee.',
     'non-refundable application fee of N$500'),
    ('b0000080-0020-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000006',
     'NAMFISA-SANDBOX-stage3-period', 'Stage 3', 'Testing period agreed in advance and no longer than two years.',
     'should not be longer than two years'),
    ('b0000080-0020-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000006',
     'NAMFISA-SANDBOX-stage7-exit', 'Stage 7', 'Successful test: apply for registration; if the model does not fit the law, NAMFISA may consider legislative amendments.',
     'NAMFISA may consider or propose amendments to the legislation'),
    ('b0000080-0020-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000007',
     'GEN-S-10-10-DRAFT-offshoring', 'para 17(2)(a)', 'Draft: off-shoring a material function would need NAMFISA prior written approval.',
     'Seek written approval from NAMFISA'),
    ('b0000080-0020-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000008',
     'CRAN-ISBP-mou-implementation', 'Strategic performance measures', 'KPI: percentage implementation of MoUs, measured per MoU; baseline 30%, target 100%.',
     'Percentage implementation of MoUs in areas of collaboration'),
    ('b0000080-0020-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000008',
     'CRAN-ISBP-national-mous', 'Strategic performance measures', 'KPI: number of national MoUs; baseline 9, target 15.',
     'Number of national collaborations and partnerships'),
    ('b0000080-0020-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000008',
     'CRAN-ISBP-nscirt', 'Table 7', 'KPI: percentage completion of NSCIRT phase zero; baseline 50%, target 100%.',
     'Percentage completion of NSCIRT phase zero'),
    ('b0000080-0020-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000001', 'b0000080-0010-4000-8000-000000000008',
     'CRAN-ISBP-ria', 'Table 7', 'KPI: number of regulatory impact assessments conducted; target 2.',
     'Number of regulatory impact assessments conducted')
ON CONFLICT (id) DO NOTHING;

-- (b) RegLens finding HITL status log
CREATE TABLE IF NOT EXISTS buffr_reglens_finding_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    finding_id VARCHAR(36) NOT NULL REFERENCES buffr_reglens_findings(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_buffr_reglens_finding_status_log
    ON buffr_reglens_finding_status_log (org_id, finding_id, changed_at DESC);

-- (c) MoU commitments
CREATE TABLE IF NOT EXISTS regulator_mou_commitments (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    mou_id VARCHAR(36) NOT NULL REFERENCES regulator_mou(id),
    topic_code VARCHAR(64) NOT NULL,
    description TEXT NOT NULL,
    lead_regulator_code VARCHAR(32),
    status VARCHAR(32) NOT NULL DEFAULT 'NOT_STARTED',
    evidence_reference VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_regulator_mou_commitments_topic UNIQUE (mou_id, topic_code)
);
CREATE INDEX IF NOT EXISTS idx_regulator_mou_commitments_mou
    ON regulator_mou_commitments (org_id, mou_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS regulator_mou_commitment_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    commitment_id VARCHAR(36) NOT NULL REFERENCES regulator_mou_commitments(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    evidence_reference VARCHAR(500),
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_regulator_mou_commitment_status_log
    ON regulator_mou_commitment_status_log (org_id, commitment_id, changed_at DESC);

-- Commitments seeded from the scope already recorded on each MoU (0048). Status NOT_STARTED
-- means "not recorded in the sandbox", not a claim about real-world progress.
INSERT INTO regulator_mou_commitments (id, org_id, mou_id, topic_code, description, lead_regulator_code) VALUES
    ('b0000080-0030-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'MOBILE_MONEY', 'Cooperation on telecommunications operators and mobile money', NULL),
    ('b0000080-0030-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'SIM_REGISTRATION_TYPE_APPROVAL', 'SIM registration and type approval', 'CRAN'),
    ('b0000080-0030-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'CYBERSECURITY', 'Cybersecurity cooperation', NULL),
    ('b0000080-0030-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'CONSUMER_PROTECTION', 'Consumer protection', NULL),
    ('b0000080-0030-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'ETA_2019', 'Electronic Transactions Act 2019', 'CRAN'),
    ('b0000080-0030-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'OPEN_BANKING_USSD', 'Open banking, open finance and USSD', 'BON'),
    ('b0000080-0030-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'INFORMATION_SHARING', 'Information sharing', NULL),
    ('b0000080-0030-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000001', 'JOINT_SUPERVISION', 'Coordination of supervisory activities in areas of mutual jurisdiction (joint working committee)', NULL),
    ('b0000080-0030-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', 'DIGITAL_FINTECH', 'Digital financial technologies', NULL),
    ('b0000080-0030-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', 'CONSUMER_PROTECTION', 'Consumer protection', NULL),
    ('b0000080-0030-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', 'CYBERSECURITY', 'Cybersecurity', NULL),
    ('b0000080-0030-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', 'SIM_REGISTRATION', 'SIM registration', 'CRAN'),
    ('b0000080-0030-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', 'ELECTRONIC_TRANSACTIONS', 'Electronic transactions and communications laws', 'CRAN'),
    ('b0000080-0030-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000001', 'c0000001-0048-4000-8000-000000000002', 'INFORMATION_SHARING', 'Periodic information sharing', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO regulator_mou_commitment_status_log (status_log_id, org_id, commitment_id, old_status, new_status, reason)
SELECT 'b0000080-0031-4000-8000-' || right(c.id, 12), c.org_id, c.id, NULL, 'NOT_STARTED', 'seed: commitment recorded from MoU scope'
FROM regulator_mou_commitments c
WHERE c.id LIKE 'b0000080-0030-%'
ON CONFLICT (status_log_id) DO NOTHING;
