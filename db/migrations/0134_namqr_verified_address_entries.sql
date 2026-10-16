-- Verified Address Entries: the public keys against which signed NAMQR codes are checked (NAMQR Standards v5.0, Annexure I). An acquirer registers a key for a merchant alias (ListVAE); a payee PSP registers a key for its org id with no alias (ListKeys). Status changes are rows in the log; a revoked key is never deleted.
CREATE TABLE namqr_verified_address_entries (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    psp_org_ref     VARCHAR(12) NOT NULL,
    address_alias   VARCHAR(50),
    key_algorithm   VARCHAR(32) NOT NULL,
    public_key_pem  TEXT NOT NULL,
    key_fingerprint VARCHAR(64) NOT NULL,
    status          VARCHAR(32) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_namqr_vae_active ON namqr_verified_address_entries (org_id, psp_org_ref, COALESCE(address_alias, '')) WHERE status = 'ACTIVE' AND deleted_at IS NULL;
CREATE INDEX idx_namqr_vae_lookup ON namqr_verified_address_entries (org_id, address_alias) WHERE deleted_at IS NULL;

CREATE TABLE namqr_verified_address_entry_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id        UUID NOT NULL REFERENCES organizations (org_id),
    entry_id      UUID NOT NULL REFERENCES namqr_verified_address_entries (id),
    old_status    VARCHAR(32),
    new_status    VARCHAR(32) NOT NULL,
    reason        TEXT,
    changed_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_namqr_vae_status_log ON namqr_verified_address_entry_status_log (org_id, entry_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('7e1f5b0a-4f55-4c1e-9d2a-2c0c8a6f1001', 'namqr_key_status', 'ACTIVE', 'Active: used to verify signed codes', 1, true, '{"next": ["REVOKED"]}'::jsonb),
    ('7e1f5b0a-4f55-4c1e-9d2a-2c0c8a6f1002', 'namqr_key_status', 'REVOKED', 'Revoked: no longer verifies codes', 2, true, '{"next": []}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

COMMENT ON TABLE namqr_verified_address_entries IS 'Public keys against which signed NAMQR codes are checked: a merchant alias key registered by an acquirer, or a payment service provider key with no alias. [domain: 37 QR simulation; class: confidential; stateful: yes]';
COMMENT ON COLUMN namqr_verified_address_entries.psp_org_ref IS 'Org id of the payment service provider as carried in tag 26 sub-tag 02';
COMMENT ON COLUMN namqr_verified_address_entries.address_alias IS 'Merchant IPP full form alias; empty for a payment service provider key';
COMMENT ON COLUMN namqr_verified_address_entries.key_fingerprint IS 'SHA-256 fingerprint of the public key';
COMMENT ON TABLE namqr_verified_address_entry_status_log IS 'Immutable record of each status change of a verified address entry key, with the reason. [domain: 37 QR simulation; class: confidential; stateful: event]';
