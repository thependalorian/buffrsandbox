-- 0172_institution_fault_scenarios.sql
-- Institution-tagged fault scenarios for the bank simulator's per-request header x-fault-scenario. Each row follows
-- the 0123 shape (http_status and message) and adds metadata.institution_code and metadata.bian_source naming the
-- Finance and Risk Management pack the rule comes from (docs/institutions/<institution>/bian/ba_finance_and_risk_management.md).
-- The resolver ignores the tags: they let a console group the catalogue. Adding a scenario is an insert.
-- Rollback: delete the rows whose code starts with FNB_, STANDARD_, NEDBANK_, NAMPOST_ or BANK_WINDHOEK_ in domain fault_scenario_code.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0172:fault_scenario_code:FNB_EWALLET_DAILY_LIMIT')::uuid, 'fault_scenario_code', 'FNB_EWALLET_DAILY_LIMIT', 'FNB eWallet daily send limit (N$5,000 per channel)', 13, true,
     '{"http_status": 422, "message": "ewallet_daily_send_limit_exceeded", "institution_code": "FNB", "bian_source": "fnb-namibia ba_finance_and_risk_management: eWallet fraud and ops risk"}'::jsonb),
    (md5('0172:fault_scenario_code:FNB_CARD_OVER_LIMIT')::uuid, 'fault_scenario_code', 'FNB_CARD_OVER_LIMIT', 'FNB credit card over limit (fee N$50.00)', 14, true,
     '{"http_status": 422, "message": "credit_card_over_limit", "institution_code": "FNB", "bian_source": "fnb-namibia ba_finance_and_risk_management: credit card risk reprint"}'::jsonb),
    (md5('0172:fault_scenario_code:STANDARD_CREDIT_APPROVAL_REQUIRED')::uuid, 'fault_scenario_code', 'STANDARD_CREDIT_APPROVAL_REQUIRED', 'Standard Bank facility subject to credit approval', 15, true,
     '{"http_status": 403, "message": "credit_approval_required", "institution_code": "STANDARD", "bian_source": "standard-bank-namibia ba_finance_and_risk_management: market and credit risk"}'::jsonb),
    (md5('0172:fault_scenario_code:STANDARD_OVERDRAFT_DISHONOUR')::uuid, 'fault_scenario_code', 'STANDARD_OVERDRAFT_DISHONOUR', 'Standard Bank business item dishonoured (1.50 percent, min N$46, max N$200)', 16, true,
     '{"http_status": 422, "message": "item_dishonoured", "institution_code": "STANDARD", "bian_source": "standard-bank-namibia ba_finance_and_risk_management: business overdraft risk lines"}'::jsonb),
    (md5('0172:fault_scenario_code:NEDBANK_MOBIMONEY_DAILY_LIMIT')::uuid, 'fault_scenario_code', 'NEDBANK_MOBIMONEY_DAILY_LIMIT', 'Nedbank MobiMoney daily limit (N$5,000)', 17, true,
     '{"http_status": 422, "message": "mobimoney_daily_limit_exceeded", "institution_code": "NEDBANK", "bian_source": "nedbank-namibia ba_finance_and_risk_management: MobiMoney security"}'::jsonb),
    (md5('0172:fault_scenario_code:NEDBANK_MOBIMONEY_DORMANT')::uuid, 'fault_scenario_code', 'NEDBANK_MOBIMONEY_DORMANT', 'Nedbank MobiMoney account dormant after 6 unused months', 18, true,
     '{"http_status": 409, "message": "account_dormant", "institution_code": "NEDBANK", "bian_source": "nedbank-namibia ba_finance_and_risk_management: MobiMoney security"}'::jsonb),
    (md5('0172:fault_scenario_code:BANK_WINDHOEK_VISHING_HOLD')::uuid, 'fault_scenario_code', 'BANK_WINDHOEK_VISHING_HOLD', 'Bank Windhoek vishing report: transactions stopped, hand off to the Contact Centre', 19, true,
     '{"http_status": 403, "message": "transactions_stopped_pending_contact_centre", "institution_code": "BANK_WINDHOEK", "bian_source": "bank-windhoek ba_finance_and_risk_management: fraud emergency"}'::jsonb),
    (md5('0172:fault_scenario_code:NAMPOST_WRONG_BENEFICIARY')::uuid, 'fault_scenario_code', 'NAMPOST_WRONG_BENEFICIARY', 'NamPost wrong beneficiary: payee name does not match', 20, true,
     '{"http_status": 422, "message": "beneficiary_name_mismatch", "institution_code": "NAMPOST", "bian_source": "nampost ba_finance_and_risk_management: risk themes mapped to published fees"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
