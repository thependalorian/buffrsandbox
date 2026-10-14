---
status: reference
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Schema port map — nampost SQL → Buffr Sandbox

## Platform canon (self-contained)

Buffr Sandbox is a **greenfield** shared digital sandbox (not a live rebrand of
`nampost_platform`). Some SQL patterns were *ported* from NamPost migrations into Wiebe
hand-rolled files under `packages/db/src/migrations/`. Namibia supervisors on Buffr:
**BoN + NAMFISA** default dual (`0004`); **CRAN** first-class seed (`0021`) for
postal / USSD / ICT / MoU-sludge rails (BoN↔CRAN MoU 6 Dec 2024; NAMFISA↔CRAN MoU
27 Nov 2023). Process without platform today; Buffr builds **now**. Exit never
auto-licences. `nampost_platform` remains untouched for production.

**Unbundle / decouple:** Ported SQL is split by domain (`0006` consent/oauth;
`0025` PIS/CoF operational types + status log; `0026` CoP). Owning services match
`docs/service-boundaries.md` — do not treat V045 as a licence to keep AIS+PIS+CoF+CoP in one
process.

| Source migration | Port? | Buffr target |
|---|---|---|
| V033 type_definition | Yes | `0001_type_definition.sql` |
| V034 organizations | Yes (org types extended) | `0002_organizations.sql` |
| V044 audit RLS | Yes → `audit_events` | `0003_audit_events.sql` |
| V046 regulators/rails/rubric | Yes | `0004_regulators_rails_rubric.sql` (BON + NAMFISA seeds) |
| `0021_seed_cran_regulator.sql` | Yes | CRAN first-class `regulators` seed |
| — (Buffr greenfield) | Yes | `0022_regulator_organizations.sql` (REGULATOR orgs BON/NAMFISA/CRAN) |
| — (Buffr greenfield) | Yes | `0023_gfin_share_columns.sql` |
| — (Buffr greenfield) | Yes | `0024_buffr_reglens.sql` (Buffr RegLens) |
| V002/V008/V041–V043 lifecycle | Yes (renamed) | `0005_lifecycle.sql` |
| V045 open banking | Yes | `0006_open_banking.sql` (consent/oauth; CoF/POL tables created here, owned by `cof-service` / `pis-service` after unbundle) |
| — (Buffr greenfield) | Yes | `0025_open_banking_pis_cof.sql` (PIS status log + payment/CoF type_definition codes) |
| — (Buffr greenfield) | Yes | `0026_confirmation_of_payee.sql` (`cop_audit_logs`, `cop_result`, `banking:payee.verify`) |
| — (Buffr greenfield) | Yes | `0027_nps_fmi_core.sql` … `0031_sadc_rtgs.sql` (Namclear/NISS/IPS/SADC FMI + PSD artefacts) |
| — (Buffr greenfield) | Yes | `0032`–`0044` masterclass + lifecycle schema (quotes, ledger/recon, risk, dispute, evidence, policy, namqr trust, card, emoney, channel, nps roadmap, economics, exit reject) |
| — (Buffr unbundle) | Yes | `0045_namqr_and_bank_status_logs.sql`, `0046_decouple_0007_cross_service_fks.sql` (0007 ownership comments + status_logs; drop cross-service FKs) |
| V001 bank/accounts/tx subset | Yes (synthetic) | `0007_synthetic_core.sql` (three historical owners — see `0045`/`0046`) |
| V018 directives + V047 committee | Yes (CHECK → type_definition) | `0009_regulator_directives_committee.sql` |
| V027–V030 courier/bill | No | — |
| V015/V016/V022 | No (pack later) | — |
| Prisma migrations | No | `pg` only, hand-rolled SQL migrations — see `docs/schema.md` |
