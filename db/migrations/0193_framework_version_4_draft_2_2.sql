-- Framework version 4 (draft): pins national-sandbox-framework.md draft 2.2 (10 November 2026),
-- including Annex F operator provenance notes. Hash is SHA-256 of the file on disk at migration time.
-- Document label 2.2 maps to register version_number 4 (integers only). Publishing remains the custodian's act.
-- Rollback: soft-delete the row (SET deleted_at = now() WHERE id = '99f3652b-27c1-5383-81ec-b69f8217a06e').
INSERT INTO framework_versions (id, org_id, version_number, issued_on, summary, document_ref, document_sha256, status) VALUES
    (
      '99f3652b-27c1-5383-81ec-b69f8217a06e',
      'a0000000-0000-4000-8000-000000000024',
      4,
      '2026-11-10',
      'Draft 2.2: Annex F operator provenance notes (innovator testing gap; internship research into commercial sandboxes; synthetic testing plus supervisory oversight; regulatory sludge; Ministry custody and working-group ask; youth skills; African sandbox partnership as a later horizon). Not an endorsement of any named firm.',
      'reglens/reglens/docs/national-sandbox-framework.md',
      '2a7c3d421d71ec810480462ff6937c136a1cfcbd2a8008dec870a5418dc708cb',
      'DRAFT'
    )
ON CONFLICT (id) DO NOTHING;
INSERT INTO framework_version_status_log (status_log_id, org_id, framework_version_id, old_status, new_status, reason, changed_at) VALUES
    (
      '64e7caf9-c01a-5f74-b172-b63fdbc331f9',
      'a0000000-0000-4000-8000-000000000024',
      '99f3652b-27c1-5383-81ec-b69f8217a06e',
      NULL,
      'DRAFT',
      'drafted_2026_11_10_v2_2',
      now()
    )
ON CONFLICT (status_log_id) DO NOTHING;
