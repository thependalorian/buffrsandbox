# Regulatory NPS (sandbox-adapted)

**Sources (do not invent PSD numbers):**

| Source | Role |
|---|---|
| [`buffr-intelligence/docs/regulatory.md`](../../buffr-intelligence/docs/regulatory.md) | **SSOT** for Intelligence public/regulatory copy and the full BoN PSD/PSDIR table |
| [`DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md`](../../DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md) | Platform framework: normative hierarchy, rail/orchestration doctrine, ledger/recon, journeys, evidence design (§§16–120) |
| `mba-agent/documents/mba-agent/regulatory/namibia/` | Gazetted determination texts |

This file is **Buffr Sandbox–only**. It does not claim Buffr Sandbox is Buffr Intelligence.
It does not replace the masterclass guide. Where sources emphasize different PSD families,
both are kept: Intelligence owns the **full determination index**; the masterclass owns
**platform design doctrine**.

---

## Normative hierarchy (masterclass §17.B)

Interpret Namibia payments as an operating stack:

1. **Primary law** — `Payment System Management Act, 2023 (Act 14 of 2023)`; `Electronic Transactions Act, 2019`; `Virtual Assets Act, 2023` (when VASP in scope).
2. **Determinations (PSD-*)** — service-level operationalization of the Act.
3. **Notices / directives** — capital, fees, limits, migration timelines (e.g. Payment System Notice No.2 2025; PSDIR-9/10).
4. **Technical / market standards** — Namibia Open Banking Standards v1.0; NAMQR Code Standards.
5. **Strategy** — NPS Strategy / Vision 2030 (user-centricity, trust/resilience, digital enablement, foresight, knowledge communities; NAMQR, Open Banking, **instant payments**, e-KYC, cross-border).

Sandbox implication: every capability change should map to at least one family in this stack
(masterclass §106 “regulatory applicability matrix”). Buffr never auto-licences.

---

## Full PSD / directive index (from Intelligence §2.1)

| Code | Meaning (Intelligence) | Sandbox posture |
|---|---|---|
| **PSD-1** | Licensing / authorisation of **PSPs** (2026 risk-based revision) | Lifecycle / exit evidence only; never auto-licence. Masterclass treats as institutional operating doctrine (§74). |
| **PSD-3** | E-money issuance, trust-account safeguards, agents | Wired sandbox: `emoney-service` `/emoney` (`emoney_*`, float recon). Not a BoN issuer licence. Bank simulator balances ≠ PSD-3 float. |
| **PSD-4** | Card transaction conduct (domestic vs cross-border) | Wired sandbox: `card-service` `/card` (`card_*`); PIS `payment_type=CARD`. Never fold into Namclear/IPS. |
| **PSD-6** | Authorisation of **PSOs / system participants**; banks **and non-banks** may participate in NISS | `fmi_authorisation_applications` (`/regulators/fmi/authorisations`) — sandbox artefacts only |
| **PSD-8** | **Administrative penalties** | `fmi_penalty_notices` — **not** STP |
| **PSD-9** | Conduct of EFT (domestic + SADC/CMA cross-border) | `fmi_eft_conduct_attestations`; Namclear EnDo/EnCr paths |
| **PSD-10** | Fees and charges (revised 2025; repeals prior PSD-10/PSD-5) | **Wired (B9):** `economics-service` `:3038` catalogue from Gazette No. 8816 (24 Dec 2025); PIS soft fee-check; never auto-licence |
| **PSD-11** | Interchange — card **and instant payment** | `ips_interchange` type_definition + IPS fee stub |
| **PSD-12** | Operational & cybersecurity (identify/protect/detect/respond/recover; RPO/RTO) | Deck health / evidence metadata — no fake compliance claim. Masterclass §69 continuous resilience. |
| **PSD-13** | Designation of systemically important systems | `fmi_designations` (Namclear + NISS = sandbox SIS **config**; IPS = candidate) |
| **PSDIR-9** | User fees / speed for CMA low-value cross-border | Cite only; domestic fee monitor is B9 (`economics-service`); cross-border fee schedule remains cite-only |
| **PSDIR-10** | CMA LV EFTs → **TCIB from 1 Apr 2027**; cease SADC-RTGS for those by **31 Mar 2027** | `sadc-rtgs-service` roadmap type_definitions |
| STP readiness | Operational attestation | `fmi_stp_attestations` — **never** labeled PSD-8 |

Masterclass §16 short baseline lists PSD-1/3/4/9/12 as the “mandatory compliance layer” for
product design. That is **not** a claim that PSD-6/8/11/13 are obsolete — those bind FMI /
penalties / interchange / SIS designation and are required for Namclear/NISS/IPS sandbox
fidelity. Use the **full table** above for sandbox regulatory artefacts.

---

## Rail-aware conduct (masterclass §§16.F, 39, 76–77)

Architecture must route by **transaction type** and jurisdiction — not a single “payments” blob:

| Rail family | Determination emphasis | Buffr Sandbox surface |
|---|---|---|
| Card (CP/CNP) | PSD-4 | `/card` (`card-service`); PIS `CARD` |
| EFT / ACH | PSD-9 | `/namclear` EnDo/EnCr → `/niss` |
| Instant push | PSD-11 interchange; NPS 2030 instant theme | `/ips` → `/niss` T+0 (NRTC aliases INSTANT) |
| RTGS high-value | NISS participant rules / PSD-6 participation | `/niss/settlements/rtgs` |
| E-money | PSD-3 | `/emoney` (`emoney-service`) trust float |
| Cross-border CMA LV | PSD-9 + PSDIR-10 | `/sadc-rtgs` (TCIB clock) |
| Open Banking | Namibia OB Standards v1.0 | `/ob` `/ais` `/pis` `/cof` `/cop` |
| NAMQR | NAMQR Code Standards | `namibia-qr-service` (separate from IPS) |

---

## Legal → technical → evidence (masterclass §58)

For each sandbox capability, keep three artefacts in docs/release notes:

1. **Business requirement**
2. **Control requirement** (policy / rail / auth / limits)
3. **Evidence requirement** (immutable event or status_log row)

Example (EFT): fee/status transparency → `POST /pis/quotes` + confirm → quote/status_log
+ payment order events.

---

## FMI sandbox artefacts (shipped)

| Method | Path | PSD |
|---|---|---|
| GET/POST | `/regulators/fmi/authorisations` | PSD-6 |
| GET | `/regulators/fmi/designations` | PSD-13 |
| GET/POST | `/regulators/fmi/penalties` | PSD-8 |
| POST | `/regulators/fmi/eft-attestations` | PSD-9 |
| POST | `/regulators/fmi/stp-attestations` | operational STP |
| GET/POST | `/regulators/fmi/pfmi-assessments` | PFMI HITL |
| GET | `/regulators/fmi/compliance-summary` | roll-up |

Never auto-approve PSD-6 or auto-designate PSD-13. `APPROVED_SANDBOX` /
`DESIGNATED_SANDBOX` = config fidelity only.

---

## Sandbox / FinTech pathways (masterclass §§16.C, 109–110)

- **BoN FinTech Framework (2022):** activity- and risk-based; Allow-and-See **or** Regulatory Sandbox; AML/CFT **not** relaxed.
- **NAMFISA sandbox guidance:** staged admission, testing agreement, reporting, exit.

Buffr captures regulator-assigned track on `sandbox_applications` — never self-assigns
Notification / Allow-and-See via an internal scorer (`docs/prd.md`).

---

## What the Bank publishes (do not invent)

Intelligence: NISS / Namclear / card / SADC-RTGS series exist; **no instant-payment series**
in the BoN workbook yet. Sandbox IPS volumes are not BoN statistics.

Calibration (cite report year from Intelligence): NISS 2025 N$1.36 trillion / 109,002 txns /
298 days — docs and Deck labels only.

Architecture: [`nps-fmi.md`](./nps-fmi.md).
