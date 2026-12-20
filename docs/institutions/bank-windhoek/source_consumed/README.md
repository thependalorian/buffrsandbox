---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
---

# Bank Windhoek — consumed crawl archives (sandbox canon)

**Source of truth:** this folder under Buffr Sandbox.

Copied from the former upstream corpus on 2026-11-09 (432 files). BA bodies live in sibling `../bian/` (Bank Windhoek mirror).

## Rules

- Do **not** copy these files back into crawl trees for re-ingest.
- Do **not** put URLs / `.pdf` paths in `bian/` bodies; cite via frontmatter `source_files`.
- `triage_demote/` and `exclude/` are audit / noise — not fee authority.
- Every in-scope file meets `../../INGEST_CONTRACT.md`; `MANIFEST.json` here is written by `python3 scripts/institution_corpus.py --check`.
- Fee authority synthesised into BA: Fees and Charges poster dated **25 June 2026** (archive under `fees_poster/`).

## Upstream

The upstream workspace retains a historical copy until a later retire pass. Policy: `docs/institutions/CORPUS_SOURCE_OF_TRUTH.md`.
