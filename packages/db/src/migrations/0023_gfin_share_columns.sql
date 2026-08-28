-- 0023_gfin_share_columns.sql
-- MoU / peer regulator metadata on gfin_share_records (prd + regulator-model).

ALTER TABLE gfin_share_records
  ADD COLUMN IF NOT EXISTS partner_regulator_code VARCHAR(32),
  ADD COLUMN IF NOT EXISTS mou_reference VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_gfin_share_partner
  ON gfin_share_records (org_id, partner_regulator_code)
  WHERE deleted_at IS NULL;
