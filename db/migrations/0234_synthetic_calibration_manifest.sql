-- 0234_synthetic_calibration_manifest.sql
-- Synthetic data calibration manifest (G-085): auditable calibration anchors for the
-- three-layer synthetic data engine. Each row names a rail, an aggregate statistic,
-- the BoN/NSA source and the privacy budget used to calibrate it. Replaces
-- hard-coded ranges in apps/synthetic-data-service/src/seed.ts with config rows.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
  ('c0850001-0001-4000-8000-000000000001', 'synthetic_calibration', 'NISS_TXN_PER_SETTLEMENT_DAY', 'NISS transactions per settlement day', 1, true, '{"rail":"NISS","statistic":"txn_per_settlement_day","value":333,"source":"BoN Annual Report 2024","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000002', 'synthetic_calibration', 'NISS_SETTLED_NAD_BN', 'NISS settled value (NAD bn, 2024)', 2, true, '{"rail":"NISS","statistic":"settled_value_nad_bn","value":1269.14,"source":"BoN Annual Report 2024","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000003', 'synthetic_calibration', 'NAMCLEAR_TXN_2025', 'Namclear transactions (2025)', 3, true, '{"rail":"Namclear","statistic":"transactions","value":30000000,"source":"BoN / Financial Afrik","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000004', 'synthetic_calibration', 'NAMCLEAR_VALUE_NAD_BN_2025', 'Namclear value (NAD bn, 2025)', 4, true, '{"rail":"Namclear","statistic":"value_nad_bn","value":447,"source":"BoN / Financial Afrik","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000005', 'synthetic_calibration', 'SADC_RTGS_NAMIBIA_SHARE_PCT', 'SADC-RTGS Namibia share (%)', 5, true, '{"rail":"SADC-RTGS","statistic":"namibia_share_pct","value":26,"source":"BoN Annual Report 2024","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000006', 'synthetic_calibration', 'SADC_RTGS_NAMIBIA_PROCESSED_RBN', 'SADC-RTGS Namibia processed (R bn)', 6, true, '{"rail":"SADC-RTGS","statistic":"namibia_processed_rbn","value":690,"source":"BoN Annual Report 2024","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000007', 'synthetic_calibration', 'INCLUSION_URBAN_PCT', 'Financial inclusion urban (%)', 7, true, '{"rail":"population","statistic":"urban_inclusion_pct","value":91.7,"source":"NSA Financial Inclusion Survey","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000008', 'synthetic_calibration', 'INCLUSION_RURAL_PCT', 'Financial inclusion rural (%)', 8, true, '{"rail":"population","statistic":"rural_inclusion_pct","value":79.3,"source":"NSA Financial Inclusion Survey","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-000000000009', 'synthetic_calibration', 'INCLUSION_EARN_LE_2000_PCT', 'Earn <= N$2,000/month (%)', 9, true, '{"rail":"population","statistic":"earn_le_2000_pct","value":54.1,"source":"NSA Financial Inclusion Survey","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-00000000000a', 'synthetic_calibration', 'CENSUS_NATIONAL_POPULATION_2023', 'National population 2023 (NSA PHC)', 10, true, '{"rail":"population","statistic":"national_population","value":3022401,"source":"NSA 2023 Population and Housing Census","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-00000000000b', 'synthetic_calibration', 'CENSUS_URBAN_POPULATION_2023', 'Urban population 2023 (NSA PHC)', 11, true, '{"rail":"population","statistic":"urban_population","value":1494992,"source":"NSA 2023 Population and Housing Census","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-00000000000c', 'synthetic_calibration', 'PRIVACY_BUDGET_EPSILON', 'Default privacy budget epsilon', 12, true, '{"rail":"privacy","statistic":"epsilon","value":2.0,"source":"MoMTSimDP (1.0, 1e-6) adapted; Bank Indonesia optimal 1-3","privacy_budget_epsilon":2.0}'::jsonb),
  ('c0850001-0001-4000-8000-00000000000d', 'synthetic_calibration', 'PRIVACY_BUDGET_DELTA', 'Default privacy budget delta', 13, true, '{"rail":"privacy","statistic":"delta","value":0.000001,"source":"MoMTSimDP","privacy_budget_epsilon":2.0}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
  label = EXCLUDED.label,
  sort_order = EXCLUDED.sort_order,
  active = EXCLUDED.active,
  metadata = EXCLUDED.metadata;
