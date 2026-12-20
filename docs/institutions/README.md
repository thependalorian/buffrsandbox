---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
supersedes:
superseded_by: 
---

# Institution service landscapes (Buffr Sandbox)

**Agent skill (workflow, corpora, templates):**
`.claude/skills/buffr-sandbox-bian-institutions/` — load when building or deepening
landscapes / BA packs so structure and resource paths are not re-derived.

**Corpus source of truth:** [CORPUS_SOURCE_OF_TRUTH.md](./CORPUS_SOURCE_OF_TRUTH.md) —
sandbox `<slug>/bian/` + `<slug>/source_consumed/` are canon. Upstream LifeCompass /
fin-agent-kg raw crawls are mining reservoirs only until covered here; deletion
is gated and not automatic.

**Ingest contract (format every consumed document meets, all five banks):** [INGEST_CONTRACT.md](./INGEST_CONTRACT.md), `npm run guard:institution-corpus`.

**Build guide (BA → seed / simulator / scenarios, with the ingest matrix):** [CREATING_A_DIGITAL_BANK.md](./CREATING_A_DIGITAL_BANK.md).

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

| Institution | Code | Landscape | BIAN BA pack (nine-file) | Visual (SVG) |
|---|---|---|---|---|
| FNB Namibia | `FNB` | [FNB_NAMIBIA_SERVICE_LANDSCAPE.md](./FNB_NAMIBIA_SERVICE_LANDSCAPE.md) | [fnb-namibia/bian/](./fnb-namibia/bian/) | [figures/fnb-namibia-service-landscape.svg](./figures/fnb-namibia-service-landscape.svg) |
| Standard Bank Namibia | `SB` | [STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md](./STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md) | [standard-bank-namibia/bian/](./standard-bank-namibia/bian/) | [figures/standard-bank-namibia-service-landscape.svg](./figures/standard-bank-namibia-service-landscape.svg) |
| Bank Windhoek | `BW` | [BANK_WINDHOEK_SERVICE_LANDSCAPE.md](./BANK_WINDHOEK_SERVICE_LANDSCAPE.md) | [bank-windhoek/bian/](./bank-windhoek/bian/) + [source_consumed/](./bank-windhoek/source_consumed/) (sandbox canon; upstream mirrored) | [figures/bank-windhoek-service-landscape.svg](./figures/bank-windhoek-service-landscape.svg) |
| Nedbank Namibia | `NED` | [NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md](./NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md) | [nedbank-namibia/bian/](./nedbank-namibia/bian/) | [figures/nedbank-namibia-service-landscape.svg](./figures/nedbank-namibia-service-landscape.svg) |
| NamPost (postal bank) | `NAMPOST` | [NAMPOST_SERVICE_LANDSCAPE.md](./NAMPOST_SERVICE_LANDSCAPE.md) | [nampost/bian/](./nampost/bian/) | [figures/nampost-service-landscape.svg](./figures/nampost-service-landscape.svg) |
| Standards crosswalk | — | [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md) | — | — |

Each BA pack uses the Bank Windhoek filenames and must be **self-contained** (fee tables / channel how-tos embedded from crawls — not stub pointers). Completeness floors and spot-check: `python3 scripts/check_bian_pack_completeness.py` (skill `buffr-sandbox-bian-institutions`). BW is canon (DEC-25, word counts pinned in `scripts/data/bian-bw-word-counts.json`); rebuild others with `curate_self_contained_bian_packs.py` + `fixup_bian_pack_floors.py`. Figures: `gen_institution_landscape_svgs.py`.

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

- `GET /bank/:institution/products` — product mix derived from the accounts that exist (the seed list defines 14 to 17 products per bank and the dev database holds them since the 2026-11-17 reseed)
- `GET /bank/:institution/accounts` (+ balances, transactions)
- `POST /bank/:institution/payments` — synthetic PIS ledger debit (On-us / EnCR / EnDo / INSTANT/NRTC)
- Clearing/settlement: EnCR/EnDo → `/namclear` → `/niss`; INSTANT → `/ips` → `/niss` (see `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules))
- `POST /bank/:institution/payee-check` — CoP name match (used by `cop-service`)
- Gateway `/ais` `/pis` `/cof` `/cop` `/ob` — Namibia OB v1.0 reference roles + sandbox CoP
- Observation Deck — caps / activity, not CBS supervision

Standing engineering rule for splits: `docs/ARCHITECTURE.md` (unbundle / decouple).

## Product app

Institution deep pages and `GET /bank/:code/products` should stay consistent with the
seed lists in each landscape file.

## Revenue authority (NamRA)

Real-world facts used by the sandbox, from the NamRA Strategic Plan 2021 to 2026 and the Annual Report 2023/4 (`docs/reference/sources/`): NamRA began operating in April 2021 under the Namibia Revenue Agency Act 12 of 2017 and administers seven revenue laws (Customs and Excise 1998, Income Tax 1981, Export Levy 2016, Petroleum Taxation 1991, Stamp Duties 1993, Transfer Duties 1993, Value-Added Tax 2000). Systems named in the sources: ITAS (tax), ASYCUDAWorld (customs), the Unique Consignment Reference, and the planned National Single Window. The Trade Verification System was launched on 16 October 2023 with the Bank of Namibia. For 2023/4 the report states 954,966 registered taxpayers, 477,164 electronic filers and net revenue of N$77.0 billion, with value added tax at 15 percent. The sandbox simulates all of this with synthetic data and connects to none of it. E-invoicing is not mandatory as at 4 November 2026.

Payment reference (added 2026-11-17): a bank copy of the ITAS Validation Rules found in the FNB crawl defines the 19 digit Taxpayer Reference Number used for tax payments (payment type, registration office, TIN, tax type, tax period). It uses the Inland Revenue Department names from before NamRA began and has not been checked against a current NamRA text, so the sandbox does not yet enforce it (gap G-045).
