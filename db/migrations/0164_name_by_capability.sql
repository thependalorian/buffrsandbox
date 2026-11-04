-- Naming audit closure (G-026). Name by capability, not by the document it came from. The ten regulatory_period codes carried a determination number as a prefix;
-- each row already records its provision in metadata.source, so the code now names the rule. The two break_glass_* domains were copies left behind when the
-- break-glass table merged into access_grants; access_grant_policy and access_grant_status are the live domains (read by identity-service), so the copies are retired.
-- Config only. Rollback: restore the old codes and set the break_glass_* rows active again.
UPDATE type_definition SET code = 'PAYMENT_COMPLAINT_ACKNOWLEDGE_BUSINESS_DAYS', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD1_COMPLAINT_ACKNOWLEDGE_BUSINESS_DAYS';
UPDATE type_definition SET code = 'LICENCE_SUSPENSION_REPRESENTATIONS_BUSINESS_DAYS', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD1_SUSPEND_REPRESENTATIONS_BUSINESS_DAYS';
UPDATE type_definition SET code = 'ADMIN_PENALTY_MAX_PER_CASE_NAD', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD8_PENALTY_MAX_PER_CASE_NAD';
UPDATE type_definition SET code = 'ADMIN_PENALTY_SHOW_CAUSE_BUSINESS_DAYS', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD8_SHOW_CAUSE_BUSINESS_DAYS';
UPDATE type_definition SET code = 'ADMIN_PENALTY_PAYMENT_BUSINESS_DAYS', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD8_PAY_PENALTY_BUSINESS_DAYS';
UPDATE type_definition SET code = 'CRITICAL_SYSTEM_RECOVERY_TIME_HOURS', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD12_RECOVERY_TIME_HOURS';
UPDATE type_definition SET code = 'CRITICAL_SYSTEM_RECOVERY_POINT_MINUTES', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD12_RECOVERY_POINT_MINUTES';
UPDATE type_definition SET code = 'CRITICAL_SYSTEM_UPTIME_PERCENT', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD12_UPTIME_PERCENT';
UPDATE type_definition SET code = 'CRITICAL_SYSTEM_RECOVERY_TESTS_PER_YEAR', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD12_RECOVERY_TESTS_PER_YEAR';
UPDATE type_definition SET code = 'TWO_FACTOR_EVERY_PAYMENT', updated_at = now() WHERE domain = 'regulatory_period' AND code = 'PSD12_TWO_FACTOR_EVERY_PAYMENT';
UPDATE type_definition SET active = false, updated_at = now() WHERE domain IN ('break_glass_policy', 'break_glass_status') AND active = true;
