# CRAN service map

Documentation only — no `cran-integration-service`. Mapping CRAN's public sitemap
sections to Buffr Sandbox capabilities has no distinct write path of its own, so it
lives here as a reference table rather than as a live microservice.

**Non-goal:** there is no integration with cran.na. Nothing on this page fetches,
scrapes, or syncs data from CRAN's live website or registers. Every row below maps a
publicly-documented CRAN function to a sandbox-only Buffr Sandbox simulation.

| CRAN sitemap section | Buffr Sandbox capability | Service |
|---|---|---|
| Licensing & enforcement | Sandbox application/testing-agreement lifecycle (never auto-licence) | `sandbox-lifecycle-service` |
| Digital trust / PKI (DigiNam, ETA 2019 Ch.5) | Root CA / CSP accreditation, digital certificates, e-signatures — see `docs/regulator-model.md` "CRAN as Root CA" | `pki-service`, `certificate-service`, `esignature-service` |
| Universal Service Fund | Tower rollout, subsidy disbursement, coverage-gap tracking (sandbox reference data) | `infrastructure-service` |
| Consumer protection / SIM registration | Rail-triggered `application_regulators` assignment via `regulator_mou` (BoN↔CRAN, NAMFISA↔CRAN) | `regulator-workflow-service` |
| ICT regulatory sandbox (policy, ISBP 2026-2030) | Buffr Sandbox itself — the shared digital layer CRAN can use as a `REGULATOR` tenant now, without waiting for its own pilot | platform-wide |
| Technical standards | Referenced as test criteria in eligibility rubrics; not separately modeled | `sandbox-lifecycle-service` |
| Postal services (Communications Act Ch. VII) | NamPost institution pack; postal-financial product testing | `host-bank-service` |

See `docs/regulator-model.md` for the full CRAN mandate mapping and MoU detail, and
`docs/service-boundaries.md` for the ownership map of every service listed above.
