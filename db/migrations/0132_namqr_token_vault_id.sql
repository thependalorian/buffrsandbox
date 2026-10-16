-- NAMQR Token Vault: the identifier in tag 65 maps to the parameters stored when the code was generated, so a scanned code can be validated against them (NAMQR Standards v5.0, section 4 and 6.4.2).
ALTER TABLE namqr_payloads ADD COLUMN token_vault_id VARCHAR(16);
CREATE UNIQUE INDEX uq_namqr_payloads_vault ON namqr_payloads (org_id, token_vault_id) WHERE deleted_at IS NULL AND token_vault_id IS NOT NULL;
COMMENT ON COLUMN namqr_payloads.token_vault_id IS 'Token Vault Unique Identifier carried in tag 65, unique within the organisation';
