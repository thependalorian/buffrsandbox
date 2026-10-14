-- 0090_applicant_transition_targets.sql
-- The application statuses an applicant may set for themselves. Every other transition is a
-- regulator decision and needs a decision role with recent MFA. Configuration, not code.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000090-0001-4000-8000-000000000001', 'applicant_transition_target', 'SUBMITTED', 'Applicant submits the application', 1, true),
    ('b0000090-0001-4000-8000-000000000002', 'applicant_transition_target', 'WITHDRAWN', 'Applicant withdraws the application', 2, true)
ON CONFLICT (domain, code) DO NOTHING;
