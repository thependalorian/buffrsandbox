-- 0079_microlending_conduct_policy.sql
-- policy-service. Microlending conduct rule pack (RegTech, advisory): thresholds and citations
-- are config, evaluated by apps/policy-service/src/microlending.ts. Sources read in full:
-- Microlending Act, 2018 (Act 7 of 2018); General Notice 571 of 2018 (Registrar, Usury Act s2C);
-- Government Notice 263 of 2018 (Minister, Microlending Act s36(1)(e)). Both notices are in
-- Government Gazette 6736 of 15 October 2018, the Act's commencement date.
-- Citation codes resolve to regulatory_provisions rows (0080).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000079-0001-4000-8000-000000000001', 'policy_family', 'MICROLENDING_CONDUCT', 'Microlending conduct (NAMFISA)', 6, true,
     '{"regulator_code":"NAMFISA"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

INSERT INTO policy_definitions (id, org_id, policy_name, policy_version, family_code, status, rules, metadata) VALUES
    ('b0000079-0002-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
     'namfisa.microlending.conduct', '2018.10.1', 'MICROLENDING_CONDUCT', 'ACTIVE',
     '{
        "loan_amount_max": 100000,
        "term_max_months": 60,
        "five_month_days": 152,
        "finance_charge_cap_5m": 0.30,
        "term_over_5m_prime_multiple": 2.0,
        "penalty_interest_monthly_max": 0.05,
        "penalty_interest_max_months": 3,
        "no_fee_without_transaction": true,
        "early_settlement_pro_rata": true,
        "cooling_off_business_days_min": 3,
        "bureau_notice_business_days": 28,
        "citations": {
          "LOAN_AMOUNT": "MLA-2018-s1-microlending-transaction",
          "TERM": "MLA-2018-s1-microlending-transaction",
          "FINANCE_CHARGE_CAP_5M": "GN-571-2018-p2a",
          "FINANCE_CHARGE_CAP_OVER_5M": "GN-571-2018-p2b",
          "PENALTY_INTEREST": "GN-263-2018-r2",
          "NO_FEE_WITHOUT_TRANSACTION": "MLA-2018-s25-1",
          "EARLY_SETTLEMENT": "MLA-2018-s25-2",
          "COOLING_OFF": "MLA-2018-s26",
          "BUREAU_NOTICE": "MLA-2018-s24-9"
        }
      }'::jsonb,
     '{"note":"Advisory RegTech check. five_month_days approximates five calendar months (5 x 30.4375). Prime rate is supplied per check, never stored here.","fidelity":"Primary-source thresholds"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO policy_definition_status_log (status_log_id, org_id, definition_id, old_status, new_status, reason) VALUES
    ('b0000079-0003-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
     'b0000079-0002-4000-8000-000000000001', NULL, 'ACTIVE', 'seed: microlending conduct rule pack')
ON CONFLICT (status_log_id) DO NOTHING;
