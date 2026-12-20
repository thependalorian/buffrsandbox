---
status: canonical
owner: Platform lead
last_reviewed: 2026-12-06
---

# Institution corpus ingest contract

Every in-scope document under `docs/institutions/<slug>/source_consumed/` meets this contract, for all five institutions. The contract is the Bank Windhoek ingest pack's, ported from the retired upstream `bw-corpus-ingest` (`scripts/build_full_corpus.py`, DEC-25) so the sandbox holds it without a runtime link. One script normalises and checks it: `scripts/institution_corpus.py`.

## Scope

In scope: every `.md` under `source_consumed/` except `README.md`, `MANIFEST.md` and the folders `triage_demote/`, `exclude/` and `reject/` (audit or noise, never ingested). The BIAN business area packs under `<slug>/bian/` are hand-authored and checked by `scripts/check_bian_pack_completeness.py`, not by this contract.

## Front matter

The document keeps its `status`, `owner` and `last_reviewed`, and carries these fourteen keys:

| Key | Meaning |
|---|---|
| `doc_id` | Unique within the bank: `<bank code>_<folder>_<file slug>` for normalised files; Bank Windhoek keeps its curated ids |
| `tier` | One of `tier_a_digital_channels`, `tier_a_fraud_security`, `tier_a_fees_legal`, `tier_a_products`, `tier_a_business_cib`, `tier_b_consumer_education`, `tier_b_news_promo` |
| `audience` | `personal`, `business`, `corporate` or `wealth` |
| `topic_code` | `products_personal`, `products_business`, `products_corporate`, `fees_legal`, `fraud_security`, `digital_channels`, `payments_ops`, `deposits_notice`, `consumer_education`, `news_promo`, `regulatory_reference` |
| `bian_business_area` | `Sales & Service`, `Operations & Execution`, `Risk & Compliance` or `Reference Data` |
| `bian_service_domain` | The Bank Windhoek pack's service-domain labels (for example `Product Management`, `Card Management`, `Wallet Management`, `Consumer Loan`) |
| `handoff` | Where a person is sent when the app cannot act, read from the bank's own documents in this corpus |
| `surface_id` | List; `surface.knowledge_answer` unless curated otherwise |
| `source_note` | What the document is (title and origin) |
| `crawled_at` | Date the extract entered the sandbox (git), else its `last_reviewed` |
| `currency_code` | `NAD` |
| `legal_basis` | `ETA_4_2019`, with sector instruments where curated (for example `ETA_4_2019;PSD-11`) |
| `chunk_hint` | `heading; FAQ Q+A together; tables whole; 300-500 tokens` |
| `embed` | `true` or `false`; a `false` carries `embed_reason` |

Handoffs: Bank Windhoek Contact Centre 061 299 1200; FNB Contact Centre 061 299 2222; Nedbank Contact Centre 061 295 2222; Standard Bank lost or stolen cards and suspected fraud 061 294 2136 (24 hours), otherwise the nearest branch (the corpus holds no general contact number for this bank); NamPost head office 061 201 9311 and the nearest Post Office.

## Body

For every document with `embed: true`:

- Text only: no URLs, `www.` hosts, markdown links, `mailto:`, or `.pdf` and `.aspx` paths. Link text stays; the target goes.
- No document-conversion noise: `<!-- image -->` markers and HTML entities are removed or decoded.
- At least 200 characters.
- Vintage floor 2025, read from the filename (SharePoint `20` spacing is undone first): a file named only for 2024 or earlier is not embedded.

## Not embedded

The file stays in the corpus with `embed: false` and an `embed_reason`: blank forms and applications, privacy, cookie and legal notices, time-limited campaign terms and draws (a product FAQ that mentions a campaign stays), regulator and statute text (the legal basis lives in configuration, not in retrieval), a vintage before 2025, or a body under 200 characters.

## Retrieval settings

`nomic-embed-text`, 768 dimensions, chunks of 300 to 500 tokens split on headings with 50 tokens of overlap, FAQ question and answer in one chunk, fee tables whole.

## Manifest and gate

`python3 scripts/institution_corpus.py --check` writes `<slug>/source_consumed/MANIFEST.json` (file, `doc_id`, tier, audience, topic, service domain, bytes, body characters, sha256, embed) and prints `ASSERT_OK` only when every bank passes. `npm run guard:institution-corpus` runs the self-test (eight gates, each proven by an injected bad case) and the check, and is part of `ci:static`.

To add documents: drop the cleaned extract under the right folder, run `python3 scripts/institution_corpus.py --normalize`, read the classification it chose in the front matter and correct it by hand where the filename misled it (the script never overwrites a key that is already set), then run the guard.
