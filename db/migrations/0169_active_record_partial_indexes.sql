-- Active-record partial indexes (org_id first, WHERE deleted_at IS NULL) for 16 soft-deletable tables that had none. Additive, no data change.
-- Rollback: DROP INDEX IF EXISTS for each index named here.
CREATE INDEX IF NOT EXISTS idx_corporate_challenges_org_active ON corporate_challenges (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_dlt_sandbox_sessions_org_active ON dlt_sandbox_sessions (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_exit_pack_artifacts_org_active ON exit_pack_artifacts (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_fmi_authorisation_applications_org_active ON fmi_authorisation_applications (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_fmi_designations_org_active ON fmi_designations (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_fmi_eft_conduct_attestations_org_active ON fmi_eft_conduct_attestations (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_fmi_penalty_notices_org_active ON fmi_penalty_notices (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_fmi_pfmi_self_assessments_org_active ON fmi_pfmi_self_assessments (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_fmi_stp_attestations_org_active ON fmi_stp_attestations (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_merchants_org_active ON merchants (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_ml_sandbox_sessions_org_active ON ml_sandbox_sessions (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_niss_collateral_positions_org_active ON niss_collateral_positions (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_niss_mrr_positions_org_active ON niss_mrr_positions (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_niss_settlement_accounts_org_active ON niss_settlement_accounts (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sadc_rtgs_settlements_org_active ON sadc_rtgs_settlements (org_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vendor_scorecards_org_active ON vendor_scorecards (org_id) WHERE deleted_at IS NULL;
