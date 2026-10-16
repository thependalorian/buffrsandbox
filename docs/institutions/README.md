---
status: reference
owner: Product owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Institution service landscapes (Buffr Sandbox)

## Honest answer

**No — each bank does not yet function as a full live bank under BIAN.**

What exists today in Buffr Sandbox:

| Layer | Status |
|---|---|
| **Product catalogue (synthetic)** | Real Namibian product *names* and `bank_product_category` per institution (`synthetic-data-service` seed + `0017`) |
| **Account / balance / txn ledger** | Synthetic only via `bank-simulator-service` |
| **Open banking** | Unbundled AIS / PISP / CoF / **CoP** against mock ASPSPs (`/ais` `/pis` `/cof` `/cop` + `/ob` consent) |
| **BIAN service domains** | Documented in these landscapes; **not** implemented as separate runtime services per bank |
| **Core banking, cards clearing, loans origination, branch ops** | Out of scope — sandbox evidence rails, not a CBS |

These landscapes are the **target map** (BIAN-aligned, NamPost-style) plus an explicit **sandbox fidelity** column so builders and supervisors never confuse a product pack with a full institution.

**Standards vocabulary:** [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md) (ISO 20022 BA, CoF vs CoP, enrollment comparative).

**NamPost:** [NAMPOST_SERVICE_LANDSCAPE.md](./NAMPOST_SERVICE_LANDSCAPE.md) is the **in-repo canon** (all five business areas + fidelity). Research source remains `fin-agent-kg/documents/nampost_namibia/` — Buffr fidelity overrides full SOE runtime claims.

## Files

| Institution | Code | Landscape |
|---|---|---|
| FNB Namibia | `FNB` | [FNB_NAMIBIA_SERVICE_LANDSCAPE.md](./FNB_NAMIBIA_SERVICE_LANDSCAPE.md) |
| Standard Bank Namibia | `SB` | [STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md](./STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md) |
| Bank Windhoek | `BW` | [BANK_WINDHOEK_SERVICE_LANDSCAPE.md](./BANK_WINDHOEK_SERVICE_LANDSCAPE.md) |
| Nedbank Namibia | `NED` | [NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md](./NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md) |
| NamPost (postal bank) | `NAMPOST` | [NAMPOST_SERVICE_LANDSCAPE.md](./NAMPOST_SERVICE_LANDSCAPE.md) |
| Standards crosswalk | — | [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md) |

## Real-world status (researched 2026-10-16)

What the public record says, so the simulation is not mistaken for the thing it imitates. Facts below come from the sources listed; anything marked unconfirmed was not found in a primary source.

| Topic | Finding | Effect on the sandbox |
|---|---|---|
| Open Banking Standards | Bank of Namibia, Namibian Open Banking Standards v1.0 (March 2025, final 25 April 2025): PAR (RFC 9126), authorisation code with PKCE (RFC 7636), scopes `banking:accounts.basic.read`, `banking:payments.write`, `banking:payments.read`, maximum consent 180 days, authorisation code at most 10 minutes (recommended), mutual TLS on every call, URI shape `https://{provider}/bon/v1/banking/...` | The scopes, consent cap and flow match (migration 0127). Confirmation of funds and payee are not in the standards and are labelled sandbox extensions. Mutual TLS and the `/bon/v1/banking` path shape are not implemented: the endpoint dictionary is a separate document that was not found |
| Open Banking timeline | Guidance note of 30 January 2026: next phase is a pilot with the Bank's Innovation Hub, slated for 2027; the Bank supports national consumer protection, data protection and cybersecurity legislation as prerequisites | This sandbox is not the pilot and is not connected to any bank. No bank has published a developer portal that could be confirmed |
| Instant payments | Went live in phases from June 2026 on the WayaMe network run by Instant Payments Namibia, a Bank of Namibia subsidiary, with Namclear as clearing partner; first participants Bank Windhoek, NamPost and Letshego Bank Namibia; first government grant payments processed 17 June 2026 | `ips-service` simulates this rail; it does not connect to it |
| NamPost | Savings bank under the Bank of Namibia; MyNamPost app and internet banking since October 2024; interoperable Visa smartcard; no home, personal or vehicle loans (microlending falls under NAMFISA); no plan for its own ATMs; a Digital Grant Account for social grants, sponsored by the Ministry of Finance and instant-payment ready, planned from early 2026 | Matches the NamPost landscape; rollout status of the grant account is unconfirmed |
| National ID | Civil Registration and Identification Act 13 of 2024 (gazetted 30 December 2024; commencement by the Minister, unconfirmed); chip-based e-ID with fingerprint matching, rollout reported for July to September 2026 with UNDP; register linked to other registers through a data exchange layer | `nprs-simulator-service` imitates a register lookup; nothing connects to the Ministry of Home Affairs |
| Statistics | NSA 2023 Population and Housing Census, final results 30 October 2024: 3,022,401 people, 14 regions, 121 constituencies; Khomas 494,605, Omaheke 102,881. No public data API was found | The loaded geography matches these figures |
| Electronic signatures | CRAN electronic signature regulations operational 15 June 2026 under the Electronic Transactions Act 4 of 2019; only signatures from CRAN-accredited providers have legal recognition; CRAN launched the DigiNam digital trust initiative | Matches `pki-service`, `certificate-service`, `esignature-service`. No CRAN regulatory sandbox was found |
| NAMFISA sandbox | Cohorts are per regulated industry (long-term and short-term insurance, medical aid, pension funds, capital markets, microlenders); the first cohort admitted ReferredBy Financial Solutions and Verime (Ergo Analytics); NAMFISA's page invites crowdfunding and peer-to-peer applications with a deadline of 23 February 2026 | Cohort 2 rules come from the documents under `docs/reference/sources`; the page text could not confirm how crowdfunding maps to a cohort |

Sources: Bank of Namibia Guidance Note on the Operationalisation of Open Banking Standards (30 January 2026) and Namibian Open Banking Standards v1.0 (bon.com.na); The Brief, New Era, The Namibian and NBC reporting on instant payments, NamPost and the e-ID; Namibia Statistics Agency census reporting via NAMPA and UNFPA; CRAN reporting via The Brief and allAfrica; NAMFISA regulatory sandbox page; Civil Registration and Identification Act explanatory memorandum (parliament.na).

## BIAN levels used here

1. **Business Area** — highest grouping (e.g. Operations & Execution; NamPost FS/ML/DT/RC/BS)
2. **Service Domain** — discrete capability (e.g. Current Account, Payment Order, CoP)
3. **Sandbox surface** — what Buffr exposes today (API / seed / Documented-gap)

## Shared sandbox surfaces (all five)

- `GET /bank/:institution/products` — live product mix from seed
- `GET /bank/:institution/accounts` (+ balances, transactions)
- `POST /bank/:institution/payments` — synthetic PIS ledger debit (On-us / EnCR / EnDo / INSTANT/NRTC)
- Clearing/settlement: EnCR/EnDo → `/namclear` → `/niss`; INSTANT → `/ips` → `/niss` (see `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules))
- `POST /bank/:institution/payee-check` — CoP name match (used by `cop-service`)
- Gateway `/ais` `/pis` `/cof` `/cop` `/ob` — Namibia OB v1.0 reference roles + sandbox CoP
- Observation Deck — caps / activity, not CBS supervision

Standing engineering rule for splits: `docs/service-boundaries.md` (unbundle / decouple).

## Product app

Institution deep pages and `GET /bank/:code/products` should stay consistent with the
seed lists in each landscape file.
