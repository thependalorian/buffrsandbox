-- 0049_application_regulator_mou_link.sql
-- Additive-only link from an application_regulators row (0005) to the MoU (0048)
-- that justified a multi-regulator assignment (e.g. mobile-money -> BoN+CRAN rows
-- both carrying the BoN<->CRAN MoU id). Soft reference: application_regulators is
-- owned by sandbox-lifecycle-service, regulator_mou by regulator-workflow-service.

ALTER TABLE application_regulators ADD COLUMN IF NOT EXISTS mou_id VARCHAR(36);

CREATE INDEX IF NOT EXISTS idx_application_regulators_mou
    ON application_regulators (org_id, mou_id) WHERE deleted_at IS NULL;
