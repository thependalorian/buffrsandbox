-- 0110_rail_participant_merge.sql
-- M3-3 (DEC-19, D-09): the four rail participant tables become rail_participants (rail_code). See docs/migrations/M3-3-rail-participant-merge.md.
-- Non-destructive: rows are copied with the same ids, the old tables are frozen (dropped in M5), four compatibility views give the old shapes.
-- Rollback: repoint namclear-service and niss-service, DROP VIEW the four views, DELETE FROM rail_participants WHERE id IN (the copied ids).

INSERT INTO rail_participants (id, org_id, rail_code, participant_code, display_name, role_code, country_code, active, metadata, created_at, deleted_at)
SELECT id, org_id, 'NAMCLEAR', participant_code, display_name, NULL, NULL, active, metadata, created_at, deleted_at
FROM namclear_participants n WHERE NOT EXISTS (SELECT 1 FROM rail_participants r WHERE r.id = n.id);
INSERT INTO rail_participants (id, org_id, rail_code, participant_code, display_name, role_code, country_code, active, metadata, created_at, deleted_at)
SELECT id, org_id, 'NISS', participant_code, display_name, role_code, NULL, active, metadata, created_at, deleted_at
FROM niss_participants n WHERE NOT EXISTS (SELECT 1 FROM rail_participants r WHERE r.id = n.id);
INSERT INTO rail_participants (id, org_id, rail_code, participant_code, display_name, role_code, country_code, active, metadata, created_at, deleted_at)
SELECT id, org_id, 'IPS', participant_code, display_name, NULL, NULL, active, metadata, created_at, deleted_at
FROM ips_participants n WHERE NOT EXISTS (SELECT 1 FROM rail_participants r WHERE r.id = n.id);
INSERT INTO rail_participants (id, org_id, rail_code, participant_code, display_name, role_code, country_code, active, metadata, created_at, deleted_at)
SELECT id, org_id, 'SADC_RTGS', participant_code, display_name, NULL, country_code, active, metadata, created_at, deleted_at
FROM sadc_rtgs_participants n WHERE NOT EXISTS (SELECT 1 FROM rail_participants r WHERE r.id = n.id);

CREATE VIEW namclear_participants_compat AS
SELECT id, org_id, participant_code, display_name, active, metadata, created_at, deleted_at FROM rail_participants WHERE rail_code = 'NAMCLEAR';
CREATE VIEW niss_participants_compat AS
SELECT id, org_id, participant_code, display_name, role_code, active, metadata, created_at, deleted_at FROM rail_participants WHERE rail_code = 'NISS';
CREATE VIEW ips_participants_compat AS
SELECT id, org_id, participant_code, display_name, active, metadata, created_at, deleted_at FROM rail_participants WHERE rail_code = 'IPS';
CREATE VIEW sadc_rtgs_participants_compat AS
SELECT id, org_id, participant_code, country_code, display_name, active, metadata, created_at, deleted_at FROM rail_participants WHERE rail_code = 'SADC_RTGS';

COMMENT ON TABLE namclear_participants IS 'FROZEN since migration 0110 (M3-3): rows moved to rail_participants (NAMCLEAR); read through namclear_participants_compat; dropped in M5';
COMMENT ON TABLE niss_participants IS 'FROZEN since migration 0110 (M3-3): rows moved to rail_participants (NISS); read through niss_participants_compat; dropped in M5';
COMMENT ON TABLE ips_participants IS 'FROZEN since migration 0110 (M3-3): rows moved to rail_participants (IPS); read through ips_participants_compat; dropped in M5';
COMMENT ON TABLE sadc_rtgs_participants IS 'FROZEN since migration 0110 (M3-3): rows moved to rail_participants (SADC_RTGS); read through sadc_rtgs_participants_compat; dropped in M5';
