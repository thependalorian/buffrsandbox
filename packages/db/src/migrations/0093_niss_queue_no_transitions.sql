-- 0093_niss_queue_no_transitions.sql
-- niss_settlement_queue rows are inserted as QUEUED and no code moves them on, so there is no
-- transition to log yet. Releasing queued settlements is not built. The status log must be created
-- in the same change that builds the release.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('conformance_exception:missing_status_log:niss_settlement_queue')::uuid, 'conformance_exception',
     'missing_status_log:niss_settlement_queue',
     'No code changes status after insert. Releasing queued settlements is not built; add a log with it',
     1, true, '{"category": "NO_TRANSITIONS", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
