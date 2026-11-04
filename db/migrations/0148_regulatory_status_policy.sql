-- Regulatory-status policy (fix F3). An unknown third-party provider is NOT_REGISTERED, not AUTHORISED. A caller may force any status that is
-- a downgrade; setting or forcing AUTHORISED needs one of the listed roles. Values are configuration so a supervisor changes them by data row.
-- Rollback: delete the rows added here.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('61001c4a-f109-5670-9f71-d364c8226bbb', 'regulatory_status_policy', 'DEFAULT_FOR_UNKNOWN_PROVIDER', 'Status returned for a provider with no fixture', 1, true, '{"value":"NOT_REGISTERED","source":"BUFFR_SANDBOX_FRAMEWORK","reason":"A gate that passes unknown providers proves nothing about enforcement"}'::jsonb),
    ('8afd1458-48cd-5b88-9646-25b75778b7c0', 'regulatory_status_policy', 'ROLES_THAT_MAY_AUTHORISE', 'Roles allowed to set or force the AUTHORISED status', 2, true, '{"value":["REGULATOR","PLATFORM_ADMIN"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
