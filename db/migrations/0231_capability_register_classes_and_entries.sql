-- Capability register (gap G-082). The table capability_register_entries and its status log are from 0096; this migration adds the five classes as configuration and the first entries.
-- A class says how real a module is, so the console never looks more complete than the platform: OPERATIONAL (built and run for real), SIMULATED_SERVICE (a working service that stands in
-- for a real system), FIXED_DEMONSTRATION (a fixed example, not general), PLANNED (designed or prepared, not deployed) and NOT_IMPLEMENTED (refused or absent). The entry's status holds its class.
-- Only the stand-ins and not-yet-built items that the PRD and the service source name are entered. A module with no entry follows its own page text. Every entry cites where the fact was read.
-- Rollback: delete the rows whose id starts md5('0231:...') from capability_register_entries, capability_register_entry_status_log and type_definition.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0231:capability_class:OPERATIONAL')::uuid, 'capability_class', 'OPERATIONAL', 'Operational', 1, true, '{"meaning":"built and run for real inside the sandbox boundary"}'::jsonb),
    (md5('0231:capability_class:SIMULATED_SERVICE')::uuid, 'capability_class', 'SIMULATED_SERVICE', 'Simulated service', 2, true, '{"meaning":"a working service that stands in for a real system"}'::jsonb),
    (md5('0231:capability_class:FIXED_DEMONSTRATION')::uuid, 'capability_class', 'FIXED_DEMONSTRATION', 'Fixed demonstration', 3, true, '{"meaning":"a fixed example, not a general capability"}'::jsonb),
    (md5('0231:capability_class:PLANNED')::uuid, 'capability_class', 'PLANNED', 'Planned', 4, true, '{"meaning":"designed or prepared, not deployed"}'::jsonb),
    (md5('0231:capability_class:NOT_IMPLEMENTED')::uuid, 'capability_class', 'NOT_IMPLEMENTED', 'Not implemented', 5, true, '{"meaning":"absent, or refused in code until an agreement exists"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO capability_register_entries (id, org_id, code, capability_sentence, owning_service, status) VALUES
    (md5('0231:capability:DLT_SANDBOX')::uuid, 'a0000000-0000-4000-8000-000000000001', 'DLT_SANDBOX', 'Ledger sessions with a Postgres-backed hash chain. Not a Besu network or any live distributed ledger.', 'distributed-ledger-sandbox-service', 'SIMULATED_SERVICE'),
    (md5('0231:capability:ML_NOTEBOOK')::uuid, 'a0000000-0000-4000-8000-000000000001', 'ML_NOTEBOOK', 'Structured scoring pipelines in Postgres, a Jupyter and MLflow stand-in built around the credit-risk-basic profile. JupyterLab runs only where a notebook container is provisioned and healthy.', 'ml-sandbox-service', 'FIXED_DEMONSTRATION'),
    (md5('0231:capability:TOKENISATION_SANDBOX')::uuid, 'a0000000-0000-4000-8000-000000000001', 'TOKENISATION_SANDBOX', 'Tokenised asset and mint records in Postgres. Not a securities registry.', 'tokenisation-sandbox-service', 'SIMULATED_SERVICE'),
    (md5('0231:capability:ATM_NETWORK')::uuid, 'a0000000-0000-4000-8000-000000000001', 'ATM_NETWORK', 'ATM and virtual teller network records. Not a live bank or NamPost ATM network.', 'atm-service', 'SIMULATED_SERVICE'),
    (md5('0231:capability:USF_INFRASTRUCTURE')::uuid, 'a0000000-0000-4000-8000-000000000001', 'USF_INFRASTRUCTURE', 'Tower, subsidy and coverage-gap records. Not live CRAN Universal Service Fund disbursement records.', 'infrastructure-service', 'SIMULATED_SERVICE'),
    (md5('0231:capability:PARTNER_AND_LIVE_CONNECTIONS')::uuid, 'a0000000-0000-4000-8000-000000000001', 'PARTNER_AND_LIVE_CONNECTIONS', 'Connections to partner test and authorised live systems. Activation is refused in code until separate agreements exist (DEC-32).', 'connection mode (packages/auth)', 'NOT_IMPLEMENTED'),
    (md5('0231:capability:WORKSPACE_NETWORK_ISOLATION')::uuid, 'a0000000-0000-4000-8000-000000000001', 'WORKSPACE_NETWORK_ISOLATION', 'Egress isolation of untrusted workspaces. A threat model and a test harness exist; the network design is not deployed (G-059).', 'workspace-service', 'PLANNED')
ON CONFLICT (id) DO NOTHING;

INSERT INTO capability_register_entry_status_log (status_log_id, org_id, capability_register_entry_id, old_status, new_status, reason, changed_by_user_id)
SELECT md5('0231:log:' || e.code)::uuid, e.org_id, e.id, NULL, e.status, 'entered 2026-11-10 from docs/PRD.md and the owning service source', NULL
FROM capability_register_entries e
WHERE e.id IN (
    md5('0231:capability:DLT_SANDBOX')::uuid, md5('0231:capability:ML_NOTEBOOK')::uuid, md5('0231:capability:TOKENISATION_SANDBOX')::uuid, md5('0231:capability:ATM_NETWORK')::uuid,
    md5('0231:capability:USF_INFRASTRUCTURE')::uuid, md5('0231:capability:PARTNER_AND_LIVE_CONNECTIONS')::uuid, md5('0231:capability:WORKSPACE_NETWORK_ISOLATION')::uuid
)
ON CONFLICT (status_log_id) DO NOTHING;
