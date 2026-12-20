-- Virtual asset compliance simulation: immutable events for custodial wallet providers, exchanges, issuers and payment service providers.
-- Sandbox only: synthetic data, no connection to real virtual asset service providers or regulators.
-- Legal basis: Namibia Virtual Assets Act; NAMFISA sandbox guidance; BoN PSD-12 (cybersecurity); Electronic Transactions Act 4 of 2019.
-- Rollback: drop the tables created here in reverse order.

CREATE TABLE virtual_asset_events (
    id               UUID PRIMARY KEY,
    org_id           UUID NOT NULL REFERENCES organizations (org_id),
    entity_type_code VARCHAR(64) NOT NULL,
    event_type_code  VARCHAR(64) NOT NULL,
    payload          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ
);
CREATE INDEX idx_virtual_asset_events_org_created ON virtual_asset_events (org_id, created_at) WHERE deleted_at IS NULL;

CREATE TABLE virtual_asset_event_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    virtual_asset_event_id UUID NOT NULL REFERENCES virtual_asset_events (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_virtual_asset_event_status_log_org_parent ON virtual_asset_event_status_log (org_id, virtual_asset_event_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'virtual_asset_entity_type', 'CUSTODIAL_WALLET_PROVIDER', 'Custodial wallet provider', 1, true, '{"owner":"Platform lead"}'::jsonb),
    ('a1b2c3d4-e5f6-7890-abcd-ef1234567891', 'virtual_asset_entity_type', 'EXCHANGE', 'Exchange', 2, true, '{"owner":"Platform lead"}'::jsonb),
    ('a1b2c3d4-e5f6-7890-abcd-ef1234567892', 'virtual_asset_entity_type', 'ISSUER', 'Issuer', 3, true, '{"owner":"Platform lead"}'::jsonb),
    ('a1b2c3d4-e5f6-7890-abcd-ef1234567893', 'virtual_asset_entity_type', 'PAYMENT_SERVICE_PROVIDER', 'Payment service provider', 4, true, '{"owner":"Platform lead"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
