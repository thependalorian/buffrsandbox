-- Framework version 6 (draft): pins national-sandbox-framework.md draft 2.4 (10 November 2026).
-- Brings in the Bank of Namibia's Revised FinTech Innovation Regulatory Framework (signed 3 March 2026) and names the Ministry of Information and Communication
-- Technology and the Ministry of Health and Social Services in the working-group list. Hash is SHA-256 of the file on disk at migration time.
-- Document label 2.4 maps to register version_number 6. Publishing remains the custodian's act.
-- Rollback: soft-delete the row (SET deleted_at = now() WHERE id = md5('0228:framework_version:6')::uuid).
INSERT INTO framework_versions (id, org_id, version_number, issued_on, summary, document_ref, document_sha256, status) VALUES
    (
      md5('0228:framework_version:6')::uuid,
      'a0000000-0000-4000-8000-000000000024',
      6,
      '2026-11-10',
      'Draft 2.4: the Bank of Namibia Revised FinTech Innovation Regulatory Framework (signed 3 March 2026) replaces the 2022 text in section 7.2: three stages, participation letter, 6-month extension, local presence for foreign applicants, testing plan items, published admitted-firms list; joint oversight with NAMFISA is no longer a Framework requirement; letter of no objection is an outcome after participation. Working-group list names the Ministry of Information and Communication Technology and the Ministry of Health and Social Services.',
      'reglens/reglens/docs/national-sandbox-framework.md',
      '675b309f369cbf7665fad404b947f293b3e2e5afaf8054461303b72dafdcab15',
      'DRAFT'
    )
ON CONFLICT (id) DO NOTHING;
INSERT INTO framework_version_status_log (status_log_id, org_id, framework_version_id, old_status, new_status, reason, changed_at) VALUES
    (
      md5('0228:framework_version_log:6')::uuid,
      'a0000000-0000-4000-8000-000000000024',
      md5('0228:framework_version:6')::uuid,
      NULL,
      'DRAFT',
      'drafted_2026_11_10_v2_4',
      now()
    )
ON CONFLICT (status_log_id) DO NOTHING;
