-- Framework version 3 (draft): every electronic message in the layer is evidence under the Electronic Transactions Act (section 13.8, no service
-- exempt), and the Namibia Revenue Agency takes part as an authority for tax, customs and e-invoicing without becoming a supervisor (section 2.2).
-- The hash is the SHA-256 of reglens/reglens/docs/national-sandbox-framework.md as drafted on 2026-11-04. Publishing is the custodian's act, with fresh
-- authentication; this row is a draft only. Rollback: soft-delete the row.
INSERT INTO framework_versions (id, org_id, version_number, issued_on, summary, document_ref, document_sha256, status) VALUES
    ('49706593-da5c-51aa-9e13-69b27f9966c3', 'a0000000-0000-4000-8000-000000000024', 3, '2026-11-04', 'Every electronic message is evidence under the Electronic Transactions Act, with no part of the layer exempt (section 13.8). The revenue authority takes part for tax, customs and electronic invoicing without becoming a supervisor (section 2.2).', 'reglens/reglens/docs/national-sandbox-framework.md', '6af3570032f5a95854c16957a78ef491765182fb8f998425045b0ee884d34633', 'DRAFT')
ON CONFLICT (id) DO NOTHING;
INSERT INTO framework_version_status_log (status_log_id, org_id, framework_version_id, old_status, new_status, reason, changed_at) VALUES
    ('00b0c2bc-3cc8-5ce4-8876-a9b0b0e0f4ae', 'a0000000-0000-4000-8000-000000000024', '49706593-da5c-51aa-9e13-69b27f9966c3', NULL, 'DRAFT', 'drafted_2026_11_04', now())
ON CONFLICT (status_log_id) DO NOTHING;
