-- Follow-up to 0148 (fix F3). The status service sees the organisation of the caller, not a role, so the authorising rule is expressed as the
-- organisation types allowed to set AUTHORISED (a named user in one of them, or a platform service call such as the demo-client seed).
-- The role row from 0148 is retired rather than edited: shipped migrations are not rewritten.
-- Rollback: reactivate ROLES_THAT_MAY_AUTHORISE and delete ORG_TYPES_THAT_MAY_AUTHORISE.

UPDATE type_definition SET active = false, updated_at = now() WHERE domain = 'regulatory_status_policy' AND code = 'ROLES_THAT_MAY_AUTHORISE';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('0b6a6f0e-7a73-5a4e-9c2e-2f1d4a5b6c70', 'regulatory_status_policy', 'ORG_TYPES_THAT_MAY_AUTHORISE',
     'Organisation types whose named users may set or keep the AUTHORISED status of a provider',
     3, true, '{"value":["REGULATOR","PLATFORM_OPERATOR"],"source":"BUFFR_SANDBOX_FRAMEWORK","reason":"A provider is authorised by a supervisor or the platform operator, never by the provider itself"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
