-- Seed CRAN as first-class Namibia regulator (pack.json already listed CRAN;
-- 0004 only seeded BON + NAMFISA). Rail-triggered on applications; not deferred
-- until ICT sandbox policy launches. See docs/regulator-model.md.

INSERT INTO regulators (id, org_id, code, name, jurisdiction, contact_email, status) VALUES
    (
      'b0000004-0001-4000-8000-000000000003',
      'a0000000-0000-4000-8000-000000000001',
      'CRAN',
      'Communications Regulatory Authority of Namibia',
      'NA',
      'sandbox@cran.na',
      'ACTIVE'
    )
ON CONFLICT (id) DO NOTHING;
