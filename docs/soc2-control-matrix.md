# SOC 2 control matrix (stub)

## Platform canon (self-contained)

Buffr Sandbox is shared digital sandbox infrastructure for banks, fintechs, and **BoN,
NAMFISA, and CRAN**. REGULATOR tenants are equal for access/audit controls. Supervisors
have process only today; Buffr ships the technical layer **now** (no wait on BoN/NAMFISA
digital programmes or CRAN ICT pilot under ISBP 2026–2030). Exit evidence / audit packs
must never be treated as a banking, NBFI, postal, telecom, or spectrum licence. Multi-
supervisor assignment uses `application_regulators` (default BoN+NAMFISA; CRAN seed
`0021` + rail/MoU sludge: BoN↔CRAN MoU 6 Dec 2024, NAMFISA↔CRAN MoU 27 Nov 2023).

**Unbundle / decouple:** Control evidence maps to owning services (e.g. CoF audit →
`cof-service`; CoP → `cop-service`; payment orders → `pis-service`; AIS reads →
`ais-service`; ACH → `namclear-service`; instant → `ips-service`; RTGS → `niss-service`).
Do not attribute all open-banking or FMI evidence to a single process. Standing rule:
`docs/service-boundaries.md`.

| Control area | Owner service | Evidence |
|---|---|---|
| CC6 Access control | identity-service | MFA for BANK_OPS / REGULATOR / PLATFORM_ADMIN |
| CC7 Change management | gateway + CI | Migration + schema.md gate |
| CC8 Risk | observation-deck-service | Breach alerts |
| PI1 Privacy | synthetic-data-service | Synthetic-only datasets |
| A1 Availability | compose / K8s | RTO ≤2h, RPO ≤5m target (PSD-12) |
| Audit immutability | audit-service + DB RLS | FORCE RLS INSERT/SELECT only |
| OB consent | open-banking-service | OAuth2 + PKCE + introspect |
| AIS evidence | ais-service | Account / balance / txn reads |
| PIS evidence | pis-service | Payment orders + status log |
| CoF evidence | cof-service | `cof_audit_logs` |
| CoP evidence | cop-service | `cop_audit_logs` |
| Namclear ACH | namclear-service | `namclear_*` batches / net positions |
| IPS instant | ips-service | `ips_*` irrevocable push + confirmations |
| NISS RTGS | niss-service | `niss_*` settlement entries (balance_after) |
| FMI PSD artefacts | regulator-workflow-service | `fmi_*` (PSD-6/8/9/13; never auto-licence) |

Define each control directly against Buffr Sandbox's own services as they are implemented
(`docs/schema.md` for table ownership; Observation Deck multi-supervisor breach alerts;
`audit_events` FORCE RLS). REGULATOR roles cover BoN / NAMFISA / CRAN tenants equally.
