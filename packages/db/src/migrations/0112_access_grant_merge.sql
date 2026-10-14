-- 0112_access_grant_merge.sql
-- M3-5 (DEC-19): break-glass grants become access_grants (grant_type_code BREAK_GLASS). See docs/migrations/M3-5-access-grant-merge.md.
-- Memberships stay in organization_members (decision D-11 is deferred). Non-destructive: rows copied with the same ids,
-- old tables frozen (dropped in M5), one compatibility view. access_grants.expires_at becomes nullable: it is set on approval.
-- Rollback: repoint identity-service, DROP VIEW break_glass_grant_compat, delete the copied rows, SET NOT NULL on expires_at when no REQUESTED row exists.

ALTER TABLE access_grants ALTER COLUMN expires_at DROP NOT NULL;
COMMENT ON COLUMN access_grants.expires_at IS 'When the grant stops being valid; set when the grant is approved, null while it is requested, denied or revoked without having been approved';

INSERT INTO access_grants (id, org_id, grant_type_code, grantee_user_id, role_code, mandate_ref, status, requested_by_user_id, decided_by_user_id, decided_at, expires_at, created_at, updated_at, deleted_at)
SELECT g.id, g.org_id, 'BREAK_GLASS', g.requested_by_user_id, NULL, g.reason, g.status, g.requested_by_user_id, g.decided_by_user_id, g.decided_at, g.expires_at, g.created_at, g.updated_at, g.deleted_at
FROM break_glass_grant g WHERE NOT EXISTS (SELECT 1 FROM access_grants a WHERE a.id = g.id);

INSERT INTO access_grant_status_log (status_log_id, org_id, access_grant_id, old_status, new_status, reason, changed_by_user_id, changed_at)
SELECT l.status_log_id, l.org_id, l.grant_id, l.old_status, l.new_status, l.reason, l.changed_by_user_id, l.changed_at
FROM break_glass_grant_status_log l WHERE NOT EXISTS (SELECT 1 FROM access_grant_status_log x WHERE x.status_log_id = l.status_log_id);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('m3-5:access_grant_policy:' || code)::uuid, 'access_grant_policy', code, label, sort_order, active, metadata
FROM type_definition WHERE domain = 'break_glass_policy'
ON CONFLICT (domain, code) DO NOTHING;

CREATE VIEW break_glass_grant_compat AS
SELECT id, org_id, grantee_user_id AS requested_by_user_id, mandate_ref AS reason, status, decided_by_user_id, decided_at, expires_at, created_at, updated_at, deleted_at
FROM access_grants WHERE grant_type_code = 'BREAK_GLASS';

COMMENT ON TABLE break_glass_grant IS 'FROZEN since migration 0112 (M3-5): rows moved to access_grants (BREAK_GLASS); read through break_glass_grant_compat; dropped in M5';
COMMENT ON TABLE break_glass_grant_status_log IS 'FROZEN since migration 0112 (M3-5): rows copied into access_grant_status_log; dropped in M5';
