-- 0022_regulator_organizations.sql
-- Mirror 0012 for supervisors: REGULATOR login/Deck tenants for BON, NAMFISA, CRAN.
-- Jurisdiction pack catalogue rows in `regulators` stay under PLATFORM_OPERATOR
-- (0004 / 0021). These orgs enable Deck tenancy and demo REGULATOR personas.

INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator, metadata) VALUES
    (
      'a0000000-0000-4000-8000-000000000020',
      'Bank of Namibia',
      'bon-na',
      'REGULATOR',
      'ACTIVE',
      false,
      '{"regulator_code":"BON"}'::jsonb
    ),
    (
      'a0000000-0000-4000-8000-000000000021',
      'NAMFISA',
      'namfisa',
      'REGULATOR',
      'ACTIVE',
      false,
      '{"regulator_code":"NAMFISA"}'::jsonb
    ),
    (
      'a0000000-0000-4000-8000-000000000022',
      'Communications Regulatory Authority of Namibia',
      'cran-na',
      'REGULATOR',
      'ACTIVE',
      false,
      '{"regulator_code":"CRAN"}'::jsonb
    )
ON CONFLICT (org_id) DO NOTHING;

INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason, changed_at) VALUES
    (
      'a0000000-0000-4000-8000-000000000120',
      'a0000000-0000-4000-8000-000000000020',
      NULL,
      'ACTIVE',
      'bootstrap: Namibia pack REGULATOR (BON)',
      now()
    ),
    (
      'a0000000-0000-4000-8000-000000000121',
      'a0000000-0000-4000-8000-000000000021',
      NULL,
      'ACTIVE',
      'bootstrap: Namibia pack REGULATOR (NAMFISA)',
      now()
    ),
    (
      'a0000000-0000-4000-8000-000000000122',
      'a0000000-0000-4000-8000-000000000022',
      NULL,
      'ACTIVE',
      'bootstrap: Namibia pack REGULATOR (CRAN)',
      now()
    )
ON CONFLICT (status_log_id) DO NOTHING;
