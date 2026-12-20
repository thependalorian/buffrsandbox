-- 0178_institution_fault_scenario_registry_codes.sql
-- 0172 tagged the institution fault scenarios with STANDARD, NEDBANK and BANK_WINDHOEK; the pack registry (packages/institution-packs) codes are SB, NED and BW.
-- Metadata-merge UPDATE by exact code, not by pattern. FNB and NAMPOST already match. 0172 is not edited.
-- Rollback: merge the old institution_code values (STANDARD, NEDBANK, BANK_WINDHOEK) back on the same codes.
UPDATE type_definition SET metadata = metadata || '{"institution_code": "SB"}'::jsonb, updated_at = now()
WHERE domain = 'fault_scenario_code' AND code IN ('STANDARD_CREDIT_APPROVAL_REQUIRED', 'STANDARD_OVERDRAFT_DISHONOUR');
UPDATE type_definition SET metadata = metadata || '{"institution_code": "NED"}'::jsonb, updated_at = now()
WHERE domain = 'fault_scenario_code' AND code IN ('NEDBANK_MOBIMONEY_DAILY_LIMIT', 'NEDBANK_MOBIMONEY_DORMANT');
UPDATE type_definition SET metadata = metadata || '{"institution_code": "BW"}'::jsonb, updated_at = now()
WHERE domain = 'fault_scenario_code' AND code = 'BANK_WINDHOEK_VISHING_HOLD';
