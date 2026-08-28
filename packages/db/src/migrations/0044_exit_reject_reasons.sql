-- 0044_exit_reject_reasons.sql
-- sandbox-lifecycle-service — exit_reject_reason catalogue + certificate reject columns.
-- Complements exit_certificate_status (DRAFT / ISSUED / REVOKED) in 0005_lifecycle.sql.
-- Also seeds audit_event_type rows for auth trust_mode (header vs session).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0082-4000-8000-000000000001', 'exit_reject_reason', 'INCOMPLETE_EVIDENCE', 'Incomplete evidence pack', 1, true, '{}'::jsonb),
    ('b0000001-0082-4000-8000-000000000002', 'exit_reject_reason', 'CAP_BREACH', 'Consumer/testing cap breach unresolved', 2, true, '{}'::jsonb),
    ('b0000001-0082-4000-8000-000000000003', 'exit_reject_reason', 'RISK_FINDING', 'Material risk / AML finding', 3, true, '{}'::jsonb),
    ('b0000001-0082-4000-8000-000000000004', 'exit_reject_reason', 'SCOPE_MISMATCH', 'Product outside agreed Testing Agreement', 4, true, '{}'::jsonb),
    ('b0000001-0082-4000-8000-000000000005', 'exit_reject_reason', 'WITHDRAWN', 'Applicant withdrew', 5, true, '{}'::jsonb),
    ('b0000001-0082-4000-8000-000000000006', 'exit_reject_reason', 'OTHER', 'Other (see notes)', 6, true, '{}'::jsonb),
    ('b0000001-0083-4000-8000-000000000001', 'audit_event_type', 'AUTH_HEADER_TRUST', 'Action under header-trust (pre/soft auth)', 7, true,
     '{"trust_mode":"header"}'::jsonb),
    ('b0000001-0083-4000-8000-000000000002', 'audit_event_type', 'AUTH_SESSION_BOUND', 'Action under verified session + membership', 8, true,
     '{"trust_mode":"session"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

ALTER TABLE sandbox_exit_certificates
  ADD COLUMN IF NOT EXISTS reject_reason_code VARCHAR(32),
  ADD COLUMN IF NOT EXISTS reject_notes TEXT;

COMMENT ON COLUMN sandbox_exit_certificates.reject_reason_code IS
  'type_definition exit_reject_reason — sandbox exit evidence only; not a licence decision';
