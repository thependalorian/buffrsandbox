---
status: reference
owner: Product owner
last_reviewed: 2026-12-06
---

# Corpus source of truth — Buffr Sandbox institutions

## Rule

**Source of truth for institution BA knowledge is only:**

`buffr-ai/buffrsandbox/docs/institutions/<slug>/`

| Artefact | Path |
|---|---|
| nine-file BA pack | `<slug>/bian/` |
| Cleaned consumed extracts | `<slug>/source_consumed/` |
| Landscape (fidelity map) | `*_SERVICE_LANDSCAPE.md` at this folder |

Do **not** treat LifeCompass crawls, fin-agent-kg, mba-agent, or upstream workspace copies as the live authority after a topic is represented here.

**Ingest format:** every in-scope document meets [INGEST_CONTRACT.md](./INGEST_CONTRACT.md) (fourteen front-matter keys, text-only bodies, vintage floor 2025), checked by `npm run guard:institution-corpus` in `ci:static`, with a `MANIFEST.json` per bank.

**Curation pass counter:** 8 (2026-12-06: FNB, Nedbank, Standard Bank and NamPost brought into the Bank Windhoek ingest contract, 0 of 208 in-scope documents before and 208 of 208 after; Bank Windhoek's 43 terms extracts of 2026-11-17 given their front matter; 255 bodies cleaned of URLs, links, file paths and conversion noise with every fee figure, percentage and table row unchanged; 71 documents kept out of retrieval with a recorded reason). Pass 7 (2026-11-17: full-text terms and product documents ingested for FNB (79), Nedbank (51), Standard Bank (38) and Bank Windhoek (53) under `source_consumed/terms/`, with corporate reports and fund fact sheets recorded as not ingested; NamPost FAQ completed to 26 of 26 and two NamPost pages added; FNB eWallet Bulk Payments page added). Remaining HOLD: D03 (owner deletion) and D04 and D05 (raw copies, owner deletion). D10 and D12 verified 2026-11-17.

## Institution slugs

| Code | Slug | Consumed status |
|---|---|---|
| `BW` | `bank-windhoek` | Upstream `source_consumed/` mirrored (424 files at the mirror; 478 on 2026-11-17 after 53 terms documents were added and the count method fixed to every `.md` under `source_consumed/`). BA mirrored. |
| `SB` | `standard-bank-namibia` | Pricing 2025 + PayPulse + Cash at Till FAQ + IB statement FAQ + internet banking and personal loan terms |
| `NED` | `nedbank-namibia` | Fees/guides/accounts/MobiMoney/mobile banking; loan HTML shells demoted; general and card terms, code of banking practice |
| `FNB` | `fnb-namibia` | July 2025 guides + eWallet/app/cellphone + DigiPlus/CardWise/contactless + lending snapshot + account, forex and credit card terms + eWallet Bulk Payments |
| `NAMPOST` | `nampost` | FS fees + products/channels + mba regulatory copies; FAQ 26/26; online shop terms; mobile team grant schedule; empty news demoted |

## Upstream mirror (Bank Windhoek)

| Location | Role |
|---|---|
| `buffr-ai/buffrsandbox/docs/institutions/bank-windhoek/` | **Canon** for Buffr Sandbox |
| Upstream authoring workspace (`voucher-audit-workspace`) | Retired as source of truth (DEC-25, 2026-11-09); the upstream copy is retained as HOLD until the owner deletes it. Nothing here reads it. |

## Workspace coverage map

| Bank | Sandbox consumed | Primary reservoir | Notes |
|---|---:|---|---|
| BW | 478 | LC consolidated + upstream | fin-agent BW tree **deleted** |
| SB | 58 | LC consolidated | fin-agent SB tree **deleted** |
| NED | 65 | LC consolidated | fin-agent + root crawl **deleted** |
| FNB | 93 | LC consolidated | fin-agent + root crawl **deleted** |
| NAMPOST | 24 | LC enhanced + mba regulatory | fin-agent nampost tree **deleted** |
| Old Mutual | — | `LifeCompass/financial_data/crawls/old_mutual_*` | **Keep in LifeCompass only** — not sandbox institutions |
| REGULATORY | — | `mba-agent/.../regulatory/namibia` | Not NAD fee packs |

## Upstream raw crawls (not SoT)

| Root | Role |
|---|---|
| `LifeCompass/consolidated_banks/` | Preferred multi-bank reservoir |
| `LifeCompass/financial_data/crawls/old_mutual_*` | Old Mutual only (keep) |
| `LifeCompass/nampost_enhanced_crawl/` | NamPost pages |
| `mba-agent/documents/.../namibia/` | Regulatory |
| `fin-agent-kg/documents/` | Pointer README + legacy `mba_cleaned/` only |

## Deletion candidate register

| ID | Path | Status |
|---|---|---|
| D01 | financial_data BW/SB (+ enhanced) crawls | **Deleted** — keep consolidated |
| D02 | `fin-agent-kg/documents/{bank_windhoek,fnb_*,nedbank_*,standard_bank_*,nampost_*}/` | **Deleted 2026-11-09** — mine LC consolidated; SoT = sandbox |
| D03 | Upstream consumed-source copy | HOLD until the owner deletes it |
| D04 | NamPost raw LifeCompass enhanced chrome | HOLD for owner deletion. FAQ 26 of 26 ingested 2026-11-17. The PostFin pages in the crawl are page-not-found bodies, so nothing is left to mine there |
| D05 | Upstream FNB eWallet raw in LC consolidated | HOLD for owner deletion. Consumer eWallet and business Bulk Payments pages are cleaned in the sandbox (2026-11-17); the eWallet contact-us pages are navigation only |
| D06 | Repo-root Nedbank complete_crawl | **Deleted** |
| D07 | financial_data FNB enhanced | **Deleted** |
| D08 | Old Mutual under LifeCompass financial_data | **KEEP** — LifeCompass only; do not delete; do not promote to sandbox institutions |
| D09 | Repo-root FNB complete_crawl | **Deleted** |
| D10 | buffr-connect / POL / etc. | N/A — verified absent from this checkout 2026-11-17 (`buffr-connect/` and `POL/` do not exist at the workspace root) |
| D11 | agent-rag-kg mba slice + fin-agent `mba_cleaned` | **Merged into `mba-agent/documents/mba-agent/` 2026-11-09**; pointers only left |
| D12 | NayaOne research | **Canon:** `sandbox-research/nayaone/`. Raw LifeCompass crawl **deleted** 2026-11-09 (manifests kept); verified 2026-11-17: only a stub README remains in `LifeCompass/crawl4AI-agent-v2/nayaone_full_crawl`. Promote to buffrsandbox only selectively later. |
| D13 | Refero crawl | **Guide:** `sandbox-research/refero/REFERO_UI_UX_GUIDE.md`. Raw `LifeCompass/crawl4AI-agent-v2/refero_sitemap_crawl` **deleted** 2026-11-09 (stub README only). Not bank fee SoT. |

## Runtime ingest (not corpus)

BA packs on disk are complete (`BIAN_COMPLETE_OK`) but are **not** ingested into
`institution-packs` / synthetic seed / national-simulation by default. How to map
BA → fidelity → seed → simulator → scenarios, with the ingest matrix: [CREATING_A_DIGITAL_BANK.md](./CREATING_A_DIGITAL_BANK.md)
(gap G-055).

## Working rule for agents

1. Curate into sandbox `bian/` + `source_consumed/` only.
2. Mine host banks from `LifeCompass/consolidated_banks/` (and NamPost enhanced). Not from fin-agent bank trees (gone).
3. Old Mutual: LifeCompass only. Never into sandbox `institutions/`.
4. mba-agent: regulatory/academic only; point institution fees to sandbox.
5. Prefer newest 2025/2026 cleaned extracts; record conflicts in pack MANIFEST.
6. Do not dump BA markdown into Postgres; follow the digital-bank ingest guide.
