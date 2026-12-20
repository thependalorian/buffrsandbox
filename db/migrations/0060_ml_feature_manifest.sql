-- 0060_ml_feature_manifest.sql
-- Closes the leakage-check gap named in docs/PRD.md § AI/ML sandbox reference §3.3: the
-- credit-scoring notebook accepted named features with no declared availability
-- stage, so a feature only knowable after loan maturity (e.g. realized repayment
-- outcome) could leak into a "sandbox-trained" score. Config-driven per the Wiebe
-- rule — a new feature (or reclassifying one as leakage) is an INSERT here, not a
-- code change in ml-sandbox-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('c0000060-0001-4000-8000-000000000001', 'ml_feature_manifest', 'applicant_income', 'Applicant income', 1, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": true, "description": "Declared income at time of application"}'::jsonb),
    ('c0000060-0001-4000-8000-000000000002', 'ml_feature_manifest', 'applicant_age', 'Applicant age', 2, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": true, "description": "Applicant age at time of application"}'::jsonb),
    ('c0000060-0001-4000-8000-000000000003', 'ml_feature_manifest', 'existing_debt_ratio', 'Existing debt ratio', 3, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": true, "description": "Debt-to-income ratio from bureau/statement data at application"}'::jsonb),
    ('c0000060-0001-4000-8000-000000000004', 'ml_feature_manifest', 'collateral_value', 'Collateral value', 4, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": true, "description": "Appraised collateral value at application"}'::jsonb),
    ('c0000060-0001-4000-8000-000000000005', 'ml_feature_manifest', 'credit_bureau_score', 'Credit bureau score', 5, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": true, "description": "Third-party bureau score pulled at application"}'::jsonb),
    ('c0000060-0001-4000-8000-000000000006', 'ml_feature_manifest', 'days_since_application', 'Days since application', 6, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": true, "description": "Elapsed days since the application was opened"}'::jsonb),

    -- Leakage features: only knowable after loan disbursement/maturity — the exact
    -- analogue to the book's "total webpages visited in the session" example.
    ('c0000060-0002-4000-8000-000000000001', 'ml_feature_manifest', 'total_repayments_made', 'Total repayments made', 1, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": false, "description": "Only known after disbursement — repayment history cannot exist at underwriting time"}'::jsonb),
    ('c0000060-0002-4000-8000-000000000002', 'ml_feature_manifest', 'final_repayment_status', 'Final repayment status', 2, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": false, "description": "The outcome label itself — only known at loan maturity"}'::jsonb),
    ('c0000060-0002-4000-8000-000000000003', 'ml_feature_manifest', 'days_to_default', 'Days to default', 3, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": false, "description": "Derived from later repayment history — not known at underwriting"}'::jsonb),
    ('c0000060-0002-4000-8000-000000000004', 'ml_feature_manifest', 'realized_recovery_amount', 'Realized recovery amount', 4, true,
        '{"notebook_profile": "credit-risk-basic", "available_at_underwriting": false, "description": "Post-default recovery — only known long after underwriting"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active,
    metadata = EXCLUDED.metadata;
