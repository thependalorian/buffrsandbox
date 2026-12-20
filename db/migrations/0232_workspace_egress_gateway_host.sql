-- Workspace egress allow-list names the gateway by the host a workspace actually reaches. The 0086 row 'gateway'
-- matched no host: in the stack the gateway is api-gateway on port 3000, and workspace containers are told
-- SANDBOX_API_URL=http://api-gateway:3000. The egress proxy compares hosts exactly, so 'gateway' allowed nothing
-- and every sandbox API call from a workspace was denied. Config only; adding a host stays an INSERT.
-- The 'localhost' row is kept: NO_PROXY already keeps loopback traffic off the proxy, and the row records that intent.
-- Rollback: UPDATE type_definition SET active = true WHERE domain = 'workspace_egress_allow' AND code = 'gateway';
--           DELETE FROM type_definition WHERE domain = 'workspace_egress_allow' AND code = 'api-gateway:3000';
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0232:workspace_egress_allow:api-gateway:3000')::uuid, 'workspace_egress_allow', 'api-gateway:3000', 'Sandbox gateway as a workspace reaches it (SANDBOX_API_URL)', 1, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

UPDATE type_definition SET active = false, updated_at = now()
 WHERE domain = 'workspace_egress_allow' AND code = 'gateway';
