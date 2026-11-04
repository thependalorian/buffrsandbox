-- Allowed moves for a reconciliation break, as configuration (read by allowedNext in reconciliation-service). A break opens, may be resolved automatically or by a
-- person, or escalated; an escalated break is resolved by a person; resolved breaks are final (a new break is opened for a new difference). Config only.
-- Rollback: set metadata back to '{}'.
UPDATE type_definition SET metadata = '{"next":["AUTO_RESOLVED","RESOLVED","ESCALATED"]}'::jsonb, updated_at = now() WHERE domain = 'reconciliation_break_status' AND code = 'OPEN';
UPDATE type_definition SET metadata = '{"next":["RESOLVED"]}'::jsonb, updated_at = now() WHERE domain = 'reconciliation_break_status' AND code = 'ESCALATED';
UPDATE type_definition SET metadata = '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'reconciliation_break_status' AND code IN ('AUTO_RESOLVED','RESOLVED');
