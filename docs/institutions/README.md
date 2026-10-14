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
