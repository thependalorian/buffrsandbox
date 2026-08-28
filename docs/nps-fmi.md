# NPS FMI architecture (Buffr Sandbox)

Sandbox financial-market infrastructure for Namibia’s domestic and regional payment
rails. **Not** live BoN, Namclear, IPS operator, NAMSWITCH, or CRISPIM. Exit /
authorisation artefacts never auto-licence a PSO or PSP.

| Canon | Path |
|---|---|
| Regulatory extract | [`regulatory-nps.md`](./regulatory-nps.md) |
| Intelligence SSOT | `buffr-intelligence/docs/regulatory.md` |
| Platform framework | `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` (read in full for doctrine; do not invent PSDs) |
| Service ownership | [`service-boundaries.md`](./service-boundaries.md) |

---

## Actor map (masterclass §22 → sandbox)

| Masterclass actor | Buffr Sandbox stand-in |
|---|---|
| Regulator(s) | BoN / NAMFISA / CRAN tenants + Observation Deck |
| Scheme / switch operators | `namclear-service`, `ips-service`, `niss-service`, `sadc-rtgs-service` (**sandbox FMI**, not live operators) |
| Banks | Institution packs + `bank-simulator-service` |
| Non-bank PSPs / TPPs | TPP portal + lifecycle applications |
| Merchants / agents / end users | Synthetic merchants/customers; agent journeys via `channel-service` |

Liability ≠ technical control: governance maps both (`docs/regulator-model.md`).

---

## Services

| Service | Port | Gateway | Owns | Role |
|---|---|---|---|---|
| `namclear-service` | 3026 | `/namclear` | `namclear_*` | ACH clearing — streams **EnDo**, **EnCr** only |
| `niss-service` | 3027 | `/niss` | `niss_*` | RTGS final settlement |
| `sadc-rtgs-service` | 3028 | `/sadc-rtgs` | `sadc_rtgs_*` | Regional RTGS + TCIB roadmap (PSDIR-10) |
| `ips-service` | 3029 | `/ips` | `ips_*` | Domestic **Instant Payment System** (24/7 irrevocable push) |
| `card-service` | 3034 | `/card` | `card_*` | PSD-4 card conduct (sandbox) |
| `emoney-service` | 3035 | `/emoney` | `emoney_*` | PSD-3 e-money + trust float |
| `channel-service` | 3036 | `/channel` | `channel_*` | USSD / agent / mobile / web playbooks |
| `nps-roadmap-service` | 3037 | `/nps-roadmap` | `nps_roadmap_*` | NPS 2030 quarterly ritual |
| `economics-service` | 3038 | `/economics` | `economics_*` | PSD-10 / Notice 2025 fee & capital monitor (B9) |

IPS is **not** a Namclear stream label. Distinct risk and lifecycle → own service.

PIS (`pis-service`) is the **journey / initiation** edge (masterclass “payment services”
intent): it does not clear or settle — it calls bank + FMI over HTTP.

---

## Rail-aware payment paths (masterclass §§39, 76–77)

| Type | Path | Conduct note |
|---|---|---|
| `ON_US` | Bank simulator only | Same-institution |
| `EnCR` / `EnDo` | PIS → bank accept → Namclear batch/net → NISS | PSD-9 EFT family |
| `INSTANT` (NRTC alias) | PIS → bank accept → IPS → NISS T+0 | Instant rail; PSD-11 interchange stub |
| High-value RTGS | `POST /niss/settlements/rtgs` | Gross; no ACH batch |
| Cross-border CMA LV | `/sadc-rtgs` | PSDIR-10 TCIB after sandbox clock ≥ 2027-04-01 |
| Card CP/CNP | `card-service` `/card` | Wired (PSD-4 sandbox) — never Namclear/IPS |
| E-money | `emoney-service` `/emoney` | Wired (PSD-3 sandbox) — trust float recon |

Domestic vs cross-border classes remain partitioned in orchestration (masterclass §32.C /
§76). “Retry everything” is not a strategy.

---

## State machines (masterclass §§77, 93)

### ACH batch (Namclear)

Instruction accepted → batched → netted → submitted to NISS → settled / failed.
Cut-offs: weekday **12h00 + 16h40**, Saturday **13h00** `Africa/Windhoek` (`0028`).
IPS does **not** wait on ACH cycles.

### Instant (IPS)

`RECEIVED` → `CONFIRMED` → `SETTLEMENT_SUBMITTED` → `SETTLED` / `FAILED`.
Irrevocable push in sandbox: reverse = **new** instruction (no unwind UPDATE).

### RTGS (NISS)

Settlement `QUEUED` → `SETTLED` / queued for liquidity / `REJECTED`.
Finality: SETTLED rows never UPDATEd; corrections = reverse settlements.
Distinguish authorization/acceptance on the bank ledger from **settlement finality** on NISS
(masterclass §93) — customer messaging should not claim settled when only bank-accepted.

---

## Ledger and reconciliation (masterclass §§25–26)

Wiebe non-negotiables already apply: `NUMERIC(15,2)` + `currency_code`; immutable ledger /
settlement entries with `balance_after`; soft-delete; no triggers.

| Layer | Status |
|---|---|
| NISS settlement accounts + entries | Shipped (`0027`, `niss-service`) |
| Namclear net positions (immutable) | Shipped |
| Product double-entry ledger + recon break loop | Wired — `ledger-service` `/ledger` |
| External settlement file ingest / aging reports | **Documented-gap** |

Do not claim Buffr Sandbox is a production double-entry core.

---

## Migrations

| File | Content |
|---|---|
| `0027_nps_fmi_core.sql` | Participants, clearing, net positions, settlement accounts/entries, IPS tables, `EnDo`/`INSTANT` |
| `0028_nps_fmi_cycles.sql` | ACH cycles + `niss_settlement_queue` |
| `0029_nps_fmi_liquidity.sql` | ILF / repo / MRR + liquidity draws |
| `0030_nps_fmi_regulatory.sql` | PSD-6/8/9/11/13 artefacts (regulator-workflow) |
| `0031_sadc_rtgs.sql` | Regional tables + PSDIR-10 roadmap |
| `0032`–`0042` | Masterclass backlog (quotes → channel / NPS 2030 ritual) — see backlog table |

---

## Calibration (docs only — cite report year)

From Intelligence / BoN NPS materials:

- NISS 2025: **N$1.36 trillion** / **109,002** transactions / **298** settlement days
- Participants framing: seven banks direct, one non-bank indirect; CSD onboarded Dec 2025
  (sandbox seeds host banks + BON + Documented CSD row)

BoN workbook has **no instant-payment series** yet — sandbox IPS is the pre-production
rail against which that baseline will be measured. Do not invent BoN IPS volumes.

---

## Honesty / non-goals

- No claim that Buffr Sandbox is WayaMe, IPN, or any named commercial IPS
- No auto PSD-6 licence or auto PSD-13 designation
- No ISO 20022 XML generation
- PSD-8 = **administrative penalties** (not STP)
- No claim of live PSD-12 certification from Deck health checks alone

---

## UI

- Web **NPS console**: `/nps` — ACH path, instant path, cycle clock, settlement balances
- TPP portal: payment types `ON_US` / `EnCR` / `EnDo` / `INSTANT` / `NRTC` / `CARD`
- Observation Deck: `GET /observation/deck/nps` HTTP fan-out (no shared SQL)

---

## Masterclass alignment backlog (follow-on — not claiming shipped)

Derived from `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` after a full read. Phases 1–5 FMI
rails are **done**; these items are gaps vs the platform framework:

| # | Gap | Masterclass anchor | Schema | Notes |
|---|---|---|---|---|
| B1 | Quote / fee / policyVersion before PIS confirm | §§58, 62, 65 | `0032_payment_quotes.sql` (`ob_payment_quotes`) | Wired: `POST /pis/quotes` + `quote_id` on pay; soft `policy-service` |
| B2 | Product double-entry ledger + recon break loop | §§25–26 | `0033_product_ledger.sql` (`ledger_*`, `reconciliation_*`) | Wired: `ledger-service` `:3030` `/ledger` (≠ `niss_*`) |
| B3 | Card rail service (PSD-4) | §§16.F, 76 | `0039_card_rail.sql` (`card_*`) | Wired: `card-service` `:3034` `/card`; PIS `payment_type=CARD` |
| B4 | E-money / trust-account segregation (PSD-3) | §§75, 73 | `0040_emoney_trust.sql` (`emoney_*`) | Wired: `emoney-service` `:3035` `/emoney`; float recon |
| B5 | Fraud / AML case engine + SIM-swap / CNP playbooks | §§41, 50, 66 | `0034_risk_cases.sql` (`risk_*`) | Wired: `risk-service` `:3031` `/risk` |
| B6 | Dispute / chargeback lifecycle objects | §§42, 91 | `0035_dispute_cases.sql` (`dispute_*`) | Wired: `dispute-service` `:3032` `/dispute` |
| B7 | NAMQR trust module in front of orchestration | §§68, 114 | `0038_namqr_trust.sql` + `0045` status_logs | Wired: `POST /namqr/trust-checks` → `POST /namqr/transactions` (HTTP bank debit); UI `/namqr` |
| B8 | Channel playbooks (USSD / agent) with same control chain | §§80–84, 119 | `0041_channel_playbooks.sql` (`channel_*`) | Wired: `channel-service` `:3036` `/channel`; PIS soft-opens session |
| B9 | Regulatory economics monitor (Notice 2025 / PSD-10) | §§79 | `0043_regulatory_economics.sql` (`economics_*`) | Wired: `economics-service` `:3038` `/economics`; Gazette 8816 fee catalogue; PIS soft fee-check on INSTANT/EnDo |
| B10 | Evidence pack gate on every FMI release | §§18, 58, 100 | `0036_evidence_packs.sql` (`evidence_*`) | Wired: `/lifecycle/evidence-packs` HITL; never auto-licence |
| B11 | Policy-as-code (limits, route eligibility, auth) | §§53, 65 | `0037_policy_evaluations.sql` (`policy_*`) | Wired: `policy-service` `:3033` `/policy` |
| B12 | NPS 2030 roadmap ritual | §§107 | `0042_nps_roadmap_ritual.sql` (`nps_roadmap_*`) | Wired: `nps-roadmap-service` `:3037`; themes from `0036` |

When implementing any backlog item: update this file + `regulatory-nps.md` + PRD in the
same change; cite masterclass section + Intelligence PSD code; no invented determinations.
