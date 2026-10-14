-- 0082_application_rejection_reasons.sql
-- A shared taxonomy of reasons for declining a sandbox application. A refusal needs a
-- code from this catalogue and written reasons. Each supervisor edits the rows for its
-- own process: adding a reason is an INSERT, not a migration. Additive only.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000082-0001-4000-8000-000000000001', 'application_rejection_reason', 'INCOMPLETE_APPLICATION', 'Required items missing or not evidenced', 1, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000002', 'application_rejection_reason', 'OUT_OF_SCOPE', 'Product outside the sandbox scope', 2, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000003', 'application_rejection_reason', 'NO_TESTING_NEED', 'No need for supervised testing shown', 3, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000004', 'application_rejection_reason', 'CONSUMER_BENEFIT_NOT_SHOWN', 'Consumer benefit not shown', 4, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000005', 'application_rejection_reason', 'INADEQUATE_SAFEGUARDS', 'Consumer or capital safeguards inadequate', 5, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000006', 'application_rejection_reason', 'GOVERNANCE_CONCERN', 'Governance or fitness concern', 6, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000007', 'application_rejection_reason', 'AML_CFT_CONCERN', 'Anti-money laundering or counter-terrorist financing concern', 7, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000008', 'application_rejection_reason', 'WRONG_PATHWAY', 'Better suited to another process or supervisor', 8, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000009', 'application_rejection_reason', 'CAPACITY', 'No capacity in the current intake', 9, true, '{}'::jsonb),
    ('c0000082-0001-4000-8000-000000000010', 'application_rejection_reason', 'OTHER', 'Other, stated in the written reasons', 10, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

ALTER TABLE sandbox_application_status_log ADD COLUMN IF NOT EXISTS reason_code VARCHAR(64);
