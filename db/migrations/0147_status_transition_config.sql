-- Status transitions as configuration (fix F6). Five services held their allowed transitions as constants in code (dispute, marketplace listing,
-- ML session, distributed-ledger session, workspace). The Wiebe rule is that fixed lists live in type_definition, and the target status machine
-- reads metadata.next. These values are copied from the code constants exactly, so behaviour does not change until each service reads them.
-- The regulatory status fixture had a list of valid statuses but no transitions; it now reads the codes of tpp_regulatory_status.
-- Rollback: remove the next key from the rows updated here.

UPDATE type_definition SET metadata = metadata || '{"next":["EVIDENCE","REJECTED"]}'::jsonb, updated_at = now() WHERE domain = 'dispute_status' AND code = 'INTAKE';
UPDATE type_definition SET metadata = metadata || '{"next":["REVIEW","REJECTED"]}'::jsonb, updated_at = now() WHERE domain = 'dispute_status' AND code = 'EVIDENCE';
UPDATE type_definition SET metadata = metadata || '{"next":["DECISION","REJECTED"]}'::jsonb, updated_at = now() WHERE domain = 'dispute_status' AND code = 'REVIEW';
UPDATE type_definition SET metadata = metadata || '{"next":["ADJUSTED","CLOSED","REJECTED"]}'::jsonb, updated_at = now() WHERE domain = 'dispute_status' AND code = 'DECISION';
UPDATE type_definition SET metadata = metadata || '{"next":["CLOSED"]}'::jsonb, updated_at = now() WHERE domain = 'dispute_status' AND code = 'ADJUSTED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'dispute_status' AND code IN ('CLOSED', 'REJECTED');

UPDATE type_definition SET metadata = metadata || '{"next":["PUBLISHED"]}'::jsonb, updated_at = now() WHERE domain = 'listing_status' AND code = 'DRAFT';
UPDATE type_definition SET metadata = metadata || '{"next":["ARCHIVED"]}'::jsonb, updated_at = now() WHERE domain = 'listing_status' AND code = 'PUBLISHED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'listing_status' AND code = 'ARCHIVED';

UPDATE type_definition SET metadata = metadata || '{"next":["READY"]}'::jsonb, updated_at = now() WHERE domain IN ('ml_session_status', 'dlt_session_status') AND code = 'PROVISIONING';
UPDATE type_definition SET metadata = metadata || '{"next":["STOPPED"]}'::jsonb, updated_at = now() WHERE domain IN ('ml_session_status', 'dlt_session_status') AND code = 'READY';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain IN ('ml_session_status', 'dlt_session_status') AND code = 'STOPPED';

UPDATE type_definition SET metadata = metadata || '{"next":["READY"]}'::jsonb, updated_at = now() WHERE domain = 'workspace_status' AND code = 'PROVISIONING';
UPDATE type_definition SET metadata = metadata || '{"next":["SUSPENDED","ABANDONED","DESTROYED"]}'::jsonb, updated_at = now() WHERE domain = 'workspace_status' AND code = 'READY';
UPDATE type_definition SET metadata = metadata || '{"next":["READY","DESTROYED"]}'::jsonb, updated_at = now() WHERE domain = 'workspace_status' AND code IN ('SUSPENDED', 'ABANDONED');
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'workspace_status' AND code = 'DESTROYED';
