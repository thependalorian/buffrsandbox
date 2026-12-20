-- Data requests, disposition tasks and deletion tombstones, wired in governance-service (gap G-073, DEC-34). Configuration only, no new table: the tables are from 0096.
-- Allowed status transitions (Wiebe: fixed lists are data; the service reads metadata.next through allowedNext), the number of days a request stays open before it is overdue,
-- the third disposition code the framework's matrix names (section 13.3: delete, anonymise or retain) and the kinds of subject a disposition task can name.
-- The due days are a sandbox operating target. No statute sets them while the platform holds synthetic data only; the data protection arrangement in the PRD governance section decides them for real data.
-- Rollback: delete the rows whose id starts md5('0230:...'); remove metadata.next and metadata.due_days from the data_request_* and disposition_task_status rows.

UPDATE type_definition SET metadata = metadata || '{"next":["IN_PROGRESS","REFUSED"]}'::jsonb, updated_at = now() WHERE domain = 'data_request_status' AND code = 'RECEIVED';
UPDATE type_definition SET metadata = metadata || '{"next":["COMPLETED","REFUSED"]}'::jsonb, updated_at = now() WHERE domain = 'data_request_status' AND code = 'IN_PROGRESS';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'data_request_status' AND code IN ('COMPLETED', 'REFUSED');

UPDATE type_definition SET metadata = metadata || '{"next":["COMPLETED","FAILED"]}'::jsonb, updated_at = now() WHERE domain = 'disposition_task_status' AND code = 'SCHEDULED';
UPDATE type_definition SET metadata = metadata || '{"next":["SCHEDULED"]}'::jsonb, updated_at = now() WHERE domain = 'disposition_task_status' AND code = 'FAILED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'disposition_task_status' AND code = 'COMPLETED';

UPDATE type_definition SET metadata = metadata || '{"due_days":30,"basis":"sandbox operating target, not a statutory period"}'::jsonb, updated_at = now() WHERE domain = 'data_request_type' AND code IN ('ACCESS', 'DELETION');

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0230:disposition_code:RETAIN')::uuid, 'disposition_code', 'RETAIN', 'Retain', 3, true, '{"leaves_tombstone":false}'::jsonb),
    (md5('0230:disposition_subject_type:DATA_REQUEST')::uuid, 'disposition_subject_type', 'DATA_REQUEST', 'Data request', 1, true, '{}'::jsonb),
    (md5('0230:disposition_subject_type:WORKSPACE')::uuid, 'disposition_subject_type', 'WORKSPACE', 'Workspace', 2, true, '{}'::jsonb),
    (md5('0230:disposition_subject_type:ORGANISATION')::uuid, 'disposition_subject_type', 'ORGANISATION', 'Organisation', 3, true, '{}'::jsonb),
    (md5('0230:disposition_subject_type:EVIDENCE_PACK')::uuid, 'disposition_subject_type', 'EVIDENCE_PACK', 'Evidence pack', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

UPDATE type_definition SET metadata = metadata || '{"leaves_tombstone":true}'::jsonb, updated_at = now() WHERE domain = 'disposition_code' AND code IN ('DELETE', 'ANONYMISE');
