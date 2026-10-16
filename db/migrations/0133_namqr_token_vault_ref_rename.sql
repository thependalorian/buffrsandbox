-- The Token Vault identifier is an external reference, not a foreign key; the name must not end in _id (conformance_unconstrained_reference_columns).
ALTER TABLE namqr_payloads RENAME COLUMN token_vault_id TO token_vault_ref;
ALTER INDEX uq_namqr_payloads_vault RENAME TO uq_namqr_payloads_vault_ref;
COMMENT ON COLUMN namqr_payloads.token_vault_ref IS 'Token Vault Unique Identifier carried in tag 65, unique within the organisation';
