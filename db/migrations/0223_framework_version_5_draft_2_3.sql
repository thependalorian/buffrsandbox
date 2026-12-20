-- Framework version 5 (draft): pins national-sandbox-framework.md draft 2.3 (10 November 2026).
-- Corrects Instant Payments Namibia (IPN) naming. Hash is SHA-256 of the file on disk at migration time.
-- Document label 2.3 maps to register version_number 5. Publishing remains the custodian's act.
-- Rollback: soft-delete the row (SET deleted_at = now() WHERE id = 'd06ea7cd-a452-527a-8f5f-1dced34bb9f0').
INSERT INTO framework_versions (id, org_id, version_number, issued_on, summary, document_ref, document_sha256, status) VALUES
    (
      'd06ea7cd-a452-527a-8f5f-1dced34bb9f0',
      'a0000000-0000-4000-8000-000000000024',
      5,
      '2026-11-10',
      'Draft 2.3: Instant Payments Namibia (IPN), a subsidiary of the Bank of Namibia. Corrects Annex F "Instant Payment Network" and the singular "Instant Payment Namibia" in rail tables and glossary.',
      'reglens/reglens/docs/national-sandbox-framework.md',
      'c1d356359f67054d70dd65ff222171b6945e0c61ca337a0ca4ce8c0173c039b2',
      'DRAFT'
    )
ON CONFLICT (id) DO NOTHING;
INSERT INTO framework_version_status_log (status_log_id, org_id, framework_version_id, old_status, new_status, reason, changed_at) VALUES
    (
      'f78e7584-2ae9-52af-96a0-e410a76a7d8c',
      'a0000000-0000-4000-8000-000000000024',
      'd06ea7cd-a452-527a-8f5f-1dced34bb9f0',
      NULL,
      'DRAFT',
      'drafted_2026_11_10_v2_3',
      now()
    )
ON CONFLICT (status_log_id) DO NOTHING;
