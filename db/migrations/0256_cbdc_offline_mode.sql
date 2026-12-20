-- CBDC settlement mode: online or offline availability for a token lifecycle event.
-- Sandbox only. Rollback: drop the column and delete the type_definition rows.

ALTER TABLE cbdc_token_lifecycle ADD COLUMN IF NOT EXISTS settlement_mode_code VARCHAR(16) NOT NULL DEFAULT 'ONLINE';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0256:cbdc_settlement_mode:ONLINE')::uuid, 'cbdc_settlement_mode', 'ONLINE', 'Online', 1, true, '{"description":"Settled while connected"}'::jsonb),
    (md5('0256:cbdc_settlement_mode:OFFLINE')::uuid, 'cbdc_settlement_mode', 'OFFLINE', 'Offline', 2, true, '{"description":"Settled without connectivity"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
