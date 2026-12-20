---
status: canonical
owner: Product owner
last_reviewed: 2026-12-20
supersedes:
superseded_by:
---

# SOURCES

Every source the project rests on, where it lives, and which canonical document uses it. Sources do not override canon: a source informs a canonical document, and the canonical document wins.

Local regulator copies live under `docs/reference/sources/` (PDF/DOCX + `.txt` extracts). Authority packs under `docs/reference/{BON,NAMFISA,CRAN,NAMRA,SANDBOX,REGLENS,ETA,FIA,DPA,POL,CONNECT,DOCTRINE}.md` consolidate those extracts and research. A `.txt` beside a PDF or DOCX is its text extract and remains first-class until an explicit delete decision.

## 1. Authority packs and local instruments

| Pack | Path | Role |
|---|---|---|
| BON | `docs/reference/BON.md` | Bank of Namibia / NPS instruments |
| NAMFISA | `docs/reference/NAMFISA.md` | NAMFISA law, levies, sandbox programme |
| CRAN | `docs/reference/CRAN.md` | CRAN PKI / accreditation / Root CA |
| NAMRA | `docs/reference/NAMRA.md` | NamRA + VAT |
| ETA | `docs/reference/ETA.md` | Electronic Transactions Act family |
| FIA | `docs/reference/FIA.md` | Financial Intelligence Act + Regulations |
| DPA | `docs/reference/DPA.md` | Data Protection Bill |
| SANDBOX | `docs/reference/SANDBOX.md` | Full `sandbox-research/` pack (453 files) |
| REGLENS | `docs/reference/REGLENS.md` | RegLens port-source docs |
| POL | `docs/reference/POL.md` | POL / Zena pattern source |
| CONNECT | `docs/reference/CONNECT.md` | Retired Buffr Connect guides |
| DOCTRINE | `docs/reference/DOCTRINE.md` | House doctrine + Buffr binding standards |

### BON (`docs/reference/BON.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `BoN-FinTech-Innovations-Regulatory-Framework-2022.txt` | extract-standalone | 33960 | `42fa32f92cc1` | standalone | PRD, migration 0130, RegLens corpus |
| `BoN-FinTech-Innovation-Regulatory-Framework-2026-Signed.pdf` | binary | 649267 | `98a732f4a60d` | has-extract | PRD, migrations 0200 and 0210, RegLens corpus |
| `BoN-FinTech-Innovation-Regulatory-Framework-2026-Signed.pdf.txt` | extract | 48000 | `0d6c65df5e76` | has-binary | PRD, migrations 0200 and 0210, RegLens corpus (pdftotext -raw) |
| `NPS-Legal-Framework.pdf` | binary | 136951 | `0e7157654763` | has-extract | PRD, GOVERNANCE |
| `NPS-Legal-Framework.pdf.txt` | extract | 13920 | `84f53b5a4fa5` | has-binary | PRD, GOVERNANCE |
| `PSD-1-Licensing-2026.pdf` | binary | 289583 | `9485ac33b769` | has-extract | PRD, RegLens |
| `PSD-1-Licensing-2026.pdf.txt` | extract | 61214 | `5c69293f9eda` | has-binary | PRD, RegLens |
| `PSD-11-Interchange.pdf` | binary | 275386 | `c8b100c1820d` | has-extract | PRD, RegLens |
| `PSD-11-Interchange.pdf.txt` | extract | 20261 | `a081c1cb044b` | has-binary | PRD, RegLens |
| `PSD-12-Operational-Cybersecurity.pdf` | binary | 229889 | `1993285f0191` | has-extract | PRD, SECURITY, RegLens |
| `PSD-12-Operational-Cybersecurity.pdf.txt` | extract | 18955 | `ef63b85a4cef` | has-binary | PRD, SECURITY, RegLens |
| `PSD-13-FMI-Designation.pdf` | binary | 667832 | `b27d2550dc05` | has-extract | PRD, RegLens |
| `PSD-13-FMI-Designation.pdf.txt` | extract | 23684 | `cd483f74d774` | has-binary | PRD, RegLens |
| `PSD-3-E-Money.pdf` | binary | 244363 | `17dfae13c344` | has-extract | PRD, RegLens |
| `PSD-3-E-Money.pdf.txt` | extract | 28603 | `feca247b69aa` | has-binary | PRD, RegLens |
| `PSD-4-Card-Transactions.pdf` | binary | 213909 | `f82cb49c60b7` | has-extract | PRD, RegLens |
| `PSD-4-Card-Transactions.pdf.txt` | extract | 14139 | `c94bb0758dec` | has-binary | PRD, RegLens |
| `PSD-6-PSO-Authorisation.pdf` | binary | 353288 | `dcd01f19d773` | has-extract | PRD, RegLens |
| `PSD-6-PSO-Authorisation.pdf.txt` | extract | 49724 | `6ecda601296a` | has-binary | PRD, RegLens |
| `PSD-8-Administrative-Penalties.pdf` | binary | 226409 | `df974931516e` | has-extract | PRD, RegLens |
| `PSD-8-Administrative-Penalties.pdf.txt` | extract | 16881 | `073446b3b5e3` | has-binary | PRD, RegLens |
| `PSMA-2023.pdf` | binary | 336456 | `727e11f9489f` | has-extract | PRD, GOVERNANCE |
| `PSMA-2023.pdf.txt` | extract | 76743 | `520535f893c1` | has-binary | PRD, GOVERNANCE |
| `Virtual-Assets-Act.pdf` | binary | 372474 | `d76d2a9d6795` | has-extract | PRD, GOVERNANCE |
| `Virtual-Assets-Act.pdf.txt` | extract | 91821 | `0822b9344e1f` | has-binary | PRD, GOVERNANCE |

### NAMFISA (`docs/reference/NAMFISA.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `Crowdfunding-Guidelines-12Dec-2025.pdf` | binary | 424424 | `932cd7371bbd` | has-extract | PRD, GOVERNANCE, crowdfunding migration |
| `Crowdfunding-Guidelines-12Dec-2025.pdf.txt` | extract | 52539 | `dc344bc53a83` | has-binary | PRD, GOVERNANCE, crowdfunding migration |
| `Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf` | binary | 1836579 | `56a6cb0c7cbc` | has-extract | PRD, GOVERNANCE |
| `Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf.txt` | extract | 997262 | `6ee40c6195ff` | has-binary | PRD, GOVERNANCE |
| `Government-Gazette-Levy-Imposition.pdf` | binary | 244915 | `9d86f17447cc` | has-extract | PRD, DATABASE |
| `Government-Gazette-Levy-Imposition.pdf.txt` | extract | 32667 | `1888e5b3083f` | has-binary | PRD, DATABASE |
| `NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx` | binary | 98223 | `0a2bd8b655fe` | has-extract | PRD, APP_FLOW, DATABASE |
| `NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx.txt` | extract | 39834 | `bc4bd192597a` | has-binary | PRD, APP_FLOW, DATABASE |
| `NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx` | binary | 546776 | `ba262369faea` | has-extract | PRD, DATABASE (0077) |
| `NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx.txt` | extract | 25632 | `5618a762644c` | has-binary | PRD, DATABASE (0077) |
| `Namibia-Financial-Institutions-Supervisory-Authority-Act-3-of-2021.pdf` | binary | 570376 | `7fecf9c869e4` | binary-without-extract | GOVERNANCE |
| `Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf` | binary | 525048 | `946c1e071e10` | has-extract | PRD, APP_FLOW, DATABASE |
| `Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf.txt` | extract | 29787 | `e5b32bd98767` | has-binary | PRD, APP_FLOW, DATABASE |

### CRAN (`docs/reference/CRAN.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `Accreditation-Regulations-GN-953-2025.pdf.txt` | extract | 103958 | `1587de003bba` | extract-only | ARCHITECTURE, certificate-service |
| `CRAN-GN-401-2026-Accreditation-Regulations-Commencement.pdf` | binary | 128116 | `fbf8b583f5d9` | has-extract | ARCHITECTURE |
| `CRAN-GN-401-2026-Accreditation-Regulations-Commencement.pdf.txt` | extract | 1899 | `d900e940a910` | has-binary | ARCHITECTURE |
| `National Root CA KI 14 Sep 2026.pdf` | binary | 1740191 | `a53e9d2db434` | has-extract | PRD DigiNam, ARCHITECTURE |
| `National Root CA KI 14 Sep 2026.pdf.txt` | extract | 4533 | `530053e360ff` | has-binary | PRD DigiNam, ARCHITECTURE |
| `PKI GOVERNANCE LZ 14 SEP 2026.pdf` | binary | 2848230 | `f9f9d21a55dc` | has-extract | PRD DigiNam, GOVERNANCE |
| `PKI GOVERNANCE LZ 14 SEP 2026.pdf.txt` | extract | 15986 | `e5b2fbec79b0` | has-binary | PRD DigiNam, GOVERNANCE |

#### Web retrievals of 2026-11-10 (BoN revision, CRAN announcement, press)

Each download was treated as untrusted data: saved to its own scratch directory, text extracted, nothing executed. The owner approved the fetches on 2026-11-10.

| File in `docs/reference/sources/` | URL | Retrieved | What it is | Status | Bytes | sha256-12 |
|---|---|---|---|---|---:|---|
| `BoN-FinTech-Innovation-Regulatory-Framework-2026-Signed.pdf` and `.pdf.txt` | https://www.bon.com.na/getattachment/About-Us/Innovation-Hub/Revised-Fintech-Innovation-Regulatory-Framework-Final-2026-Version-Signed.pdf.aspx?lang=en-ZA | 2026-11-10 | Bank of Namibia, Revised FinTech Innovation Regulatory Framework, 25 pages, signed by Governor Ebson Uanguta on 3 March 2026, effective on signature | Official publication | 649267 | `98a732f4a60d` |
| `CRAN-Regulatory-Sandboxes-Unlocking-Namibias-Digital-Future-12Jun2026.md` | https://www.cran.na/?p=22741 | 2026-11-10 | CRAN announcement dated 12 June 2026 (posted on cran.na 2026-08-27), issued by Abraham Eita: the ICT sandbox is planned, a framework follows, then pilot testing. An announcement of intent, not a framework | Official publication | 5310 | `a032687c0d4b` |
| `Villager-Regulatory-Sandboxes-Eita-15Jun2026.md` | https://www.thevillager.com.na/opinion/2026/regulatory-sandboxes-unlocking-namibias-digital-future/ | 2026-11-10 | Opinion article in The Villager (15 June 2026) by Abraham Eita, a CRAN analyst. Reproduced in full at the owner's instruction; republication permission is not on file (G-058). Shown on the About page | Press | 4636 | `2091d713d0ba` |

### NAMRA (`docs/reference/NAMRA.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `NamRA-Annual-Report-2023-4.pdf` | binary | 3752425 | `00de573bd8b8` | has-extract | PRD, customs-service |
| `NamRA-Annual-Report-2023-4.pdf.txt` | extract | 347051 | `06567e84a550` | has-binary | PRD, customs-service |
| `NamRA-Strategic-Plan-2021-2026.pdf` | binary | 3243949 | `38c4eab06c68` | has-extract | PRD, DATABASE tax |
| `NamRA-Strategic-Plan-2021-2026.pdf.txt` | extract | 73760 | `5b650406e046` | has-binary | PRD, DATABASE tax |
| `VAT-Act-2000.pdf` | binary | 995795 | `3bce82b75173` | has-extract | e-invoicing, tax-admin, DATABASE |
| `VAT-Act-2000.pdf.txt` | extract | 362679 | `3a3a8f161cd3` | has-binary | e-invoicing, tax-admin, DATABASE |

### ETA (`docs/reference/ETA.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `Electronic-Signature-Regulations-GN-335-2025.pdf.txt` | extract | 25741 | `a7394e3f851f` | extract-only | ARCHITECTURE, esignature-service |
| `Electronic-Transactions-Act-4-of-2019-LAC-annotated.pdf.txt` | extract | 92788 | `515cbcab3c9c` | extract-only | ARCHITECTURE §11 |
| `Electronic-Transactions-Act-4-of-2019.pdf` | binary | 525705 | `f435d1d10238` | has-extract | ARCHITECTURE §11 |
| `Electronic-Transactions-Act-4-of-2019.pdf.txt` | extract | 92827 | `ca9ad32e90d1` | has-binary | ARCHITECTURE §11 |
| `GN-182-2026-ETA-s20-Ch5-Commencement-GG-8949.pdf.txt` | extract | 118602 | `c217c906d534` | extract-only | ARCHITECTURE §11 |

### FIA (`docs/reference/FIA.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `FIA-Regulations-2015.pdf` | binary | 2022744 | `4ee4f352edb0` | has-extract | DATABASE fia_obligation, RegLens |
| `FIA-Regulations-2015.pdf.txt` | extract | 143906 | `6afe9b0b0a18` | has-binary | DATABASE fia_obligation, RegLens |
| `FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf` | binary | 512500 | `8ff4f7521b6a` | has-extract | PRD, SECURITY, RegLens |
| `FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf.txt` | extract | 162136 | `7fe396c808e8` | has-binary | PRD, SECURITY, RegLens |

### DPA (`docs/reference/DPA.md`)

| File in `docs/reference/sources/` | Kind | Bytes | sha256-12 | Pair | Used by |
|---|---|---:|---|---|---|
| `Namibia_DPA-Bill.pdf` | binary | 371580 | `771c94f562c6` | binary-without-extract | SECURITY, DATABASE retention |

### SANDBOX research (`docs/reference/SANDBOX.md`)

Home: workspace `sandbox-research/` (not the stub files at workspace root). Inventory **453/453** in the pack. Start-here embeds: canon GLOBAL / SANDBOX_PRD_COMPLETE / NAMPOST, nayaone analysis + SYNTHESIS + MANIFEST, Refero guide. `sandbox.md` TOC entries 1–35 have disposition rows in the pack.

| Path (real content) | Role |
|---|---|
| `sandbox-research/README.md` | Research home + promotion rule |
| `sandbox-research/canon/sandbox.md` | Bundle of 35 source files |
| `sandbox-research/canon/GLOBAL_SANDBOX_RESEARCH.md` | Comparative sandbox research (unsourced fees — design ideas only) |
| `sandbox-research/canon/SANDBOX_PRD_COMPLETE.md` | v3.0 strategic PRD draft |
| `sandbox-research/canon/NAMPOST_SANDBOX.md` | Pointer to `nampost_platform/docs/NAMPOST_SANDBOX.md` (**MISSING** on disk; gap recorded) |
| `sandbox-research/nayaone/` | NayaOne pack (371 files) |
| `sandbox-research/refero/` | Refero UI/UX guide (76 files) |

Workspace-root `sandbox.md`, `GLOBAL_SANDBOX_RESEARCH.md`, and `NAYAONE_ANALYSIS_FOR_NAMIBIA_SANDBOX.md` are **stubs** that only point into `sandbox-research/`. Do not treat stubs as content.

Machine inventory: `docs/reference/_inventory/sources_60.json` (59 files after GN-401 duplicate delete; originally 60/60 assigned) and `docs/reference/_inventory/sandbox_research_453.json` (453/453).

Only the PDFs and DOCX files are the legal copy of record when present (Gazette/regulation rows that exist as text extracts only keep the extract as copy of record until the PDF is added). Extracts may contain extraction errors.

## 2. Internal and external reference projects

| Source | Location | Pack | Role | Runtime dependency? | Used for |
|---|---|---|---|---|---|
| POL / Zena PRD | `../../POL/zenaprd.md` | POL | Pattern source | No | DPI, proof of life, consent, data architecture, NPRS and NSA simulation (gap G-023) |
| Buffr AIS Platform Guide | `../../../buffr-connect/BUFFR_AIS_PLATFORM_GUIDE.md` (retired) | CONNECT | Reference implementation | No | OIDC and AIS patterns |
| Bank Simulators Guide | `../../../buffr-connect/BANK_SIMULATORS_GUIDE.md` (retired) | CONNECT | Reference | No | Bank-specific adapter patterns |
| RegLens workspace | `../reglens/` | REGLENS | Port-source reference only; not a separate product | No | Corpus, finding and review patterns (`reglens-service`) |
| RegLens thesis | `../reglens/reglens/docs/thesis.md` | REGLENS | Rationale | No | PRD (sludge), SECURITY (AI controls) |
| RegLens quality standards | `../reglens/reglens/docs/quality_goals.md` | REGLENS | Quality bar | No | TESTING, SECURITY (AI controls) |
| National Sandbox Framework | `../reglens/reglens/docs/national-sandbox-framework.md` | REGLENS | Regulator-facing framework; keep consistent with PRD | No | PRD |
| RegLens concept note | `../reglens/reglens/docs/concept_note.md` | REGLENS | Concept | No | PRD |
| LifeCompass documents (Old Mutual Namibia crawled data) | `/Users/georgenekwaya/Downloads/ai-agent-mastery-main/LifeCompass/documents/` (10 files) | External reference | Crawled public insurer data, untrusted | No | Insurance, health and wealth simulation enhancement plan (`docs/INSURANCE_HEALTH_WEALTH_ENHANCEMENT_PLAN.md`), terminology and product domain knowledge only; not law, not copied |
| RegLens BoN youth programme note | `../reglens/reglens/docs/bon_fintech_youth_programme_note.md` | REGLENS | Note | No | PRD context |
| Global Sandbox Research | `../../../sandbox-research/canon/GLOBAL_SANDBOX_RESEARCH.md` | SANDBOX | Market and design precedent | No | PRD (competitive landscape) |
| NayaOne Namibia analysis | `../../../sandbox-research/nayaone/analysis/NAYAONE_ANALYSIS_FOR_NAMIBIA_SANDBOX.md` | SANDBOX | Vendor / digital sandbox research | No | Design ideas only |
| Digital Banking Masterclass | `../../DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` | DOCTRINE | Platform doctrine | No | DATABASE, DESIGN_SYSTEM section 4b |
| Namibia payment system determinations research | `../../Namibia_Payment_System_Determinations_Research_2026.md` | DOCTRINE | Regulatory baseline | No | PRD, GOVERNANCE |
| Buffr Security Standard (rev 3) | `../BUFFR_SECURITY_STANDARD.md` | DOCTRINE | Binding standard | No | SECURITY, DATABASE |
| Buffr SOC 2 programme | `../BUFFR_SOC2_PROGRAMME.md` | DOCTRINE | Controls and evidence programme | No | SECURITY, GOVERNANCE |
| Buffr ID and domains | `../BUFFR_ID_AND_DOMAINS.md` | DOCTRINE | Canonical hostnames, Buffr ID | No | ARCHITECTURE, OPERATIONS |
| Account deletion and retention guide | `../ACCOUNT_DELETION_DATA_ERASURE_RETENTION_GUIDE.md` | DOCTRINE | Deletion model | No | DATABASE section 13 |
| Vibe Coding Blueprint | `../The_Vibe_Coding_Blueprint.pdf` | DOCTRINE | Documentation canon pattern | No | This documentation set (AGENTS) |
| System design master guide | `../../SYSTEM_DESIGN_MASTER_GUIDE.md` | DOCTRINE | House tie-breaker for design disputes | No | ARCHITECTURE |

Buffr Sandbox must not depend on any of these at runtime unless the owner approves it in `docs/PRD.md § Decisions`.

## 3. Abbreviations

**IPN** = Instant Payments Namibia, a subsidiary of the Bank of Namibia (DEC-31; supersedes DEC-10). Used in the PRD, the national sandbox framework draft and institution notes for the simulated instant rail. The sandbox does not connect to the live operator.

## 4. Consolidation / merge plan (2026-11-09)

### Goal and rules

- Authority packs under `docs/reference/`; PDFs/DOCX stay in `sources/`; `.txt` extracts stay unless a proven byte-identical duplicate is deleted.
- Coverage: **60/60** `docs/reference/sources/` and **453/453** `sandbox-research/`.
- NAMFISA.md is not SANDBOX.md. REGLENS.md is its own pack. SANDBOX.md is fed from `sandbox-research/`.
- Sources inform canon; canon wins. Do not invent missing Gazette/PDF text.

### Sources inventory status

- `docs/reference/sources/`: **60/60** assigned at consolidation start; **59** remain after deleting the proven GN-401 duplicate txt (see §1 tables).
- `sandbox-research/`: **453/453** assigned to SANDBOX.md inventory.
- Proven duplicate deleted: `GN-401-2026-Accreditation-Regulations-Commencement-GG-8948.pdf.txt` (was ≡ `CRAN-GN-401-…pdf.txt`).

### Gaps on disk (recorded, not skipped)

| Gap | Detail |
|---|---|
| Binary without extract | `Namibia-Financial-Institutions-Supervisory-Authority-Act-3-of-2021.pdf`, `Namibia_DPA-Bill.pdf` |
| Extract without PDF | `Accreditation-Regulations-GN-953-2025.pdf.txt`, `Electronic-Signature-Regulations-GN-335-2025.pdf.txt`, `Electronic-Transactions-Act-4-of-2019-LAC-annotated.pdf.txt`, `GN-182-2026-ETA-s20-Ch5-Commencement-GG-8949.pdf.txt` |
| Proven duplicate (deleted) | `GN-401-2026-Accreditation-Regulations-Commencement-GG-8948.pdf.txt` ≡ `CRAN-GN-401-2026-Accreditation-Regulations-Commencement.pdf.txt` (sha256-12 `d900e940a910`); CRAN-named extract kept |
| Standalone extract | `BoN-FinTech-Innovations-Regulatory-Framework-2022.txt` |
| Bundle-only (sandbox.md) | Open Banking Standards (TOC 13, lines 7022–10721); NAMQR (14, 10722–16954); NPS Fraud Report (16, 17196–17277); Payment System Notice (18, 18642–18897); PSD-7 (23, 20832–20964); PSD-9 (25, 21441–21514) |
| Owner G-052 missing | PSD-10 / PSDIR-10; EDICOM / DDD — cannot invent |

### Script retarget list

| Script | Change |
|---|---|
| `scripts/reglens-corpus-spec.mjs` | Prefer pack path + instrument anchor when substring checks pass; otherwise keep `.txt` path |
| `scripts/generate-crowdfunding-migration.mjs` | Resolve NAMFISA extract text via pack section or retained `.txt` |

### Verification

- `node scripts/doc-canon-check.mjs`
- RegLens corpus check (`npm run reglens:corpus:check` or project equivalent)
- Crowdfunding generator still resolves text
- Counts: 60/60 and 453/453

### Status

**Executed 2026-11-09** — packs created; inventories written; stub paths rewritten to `sandbox-research/`; corpus `text:` and crowdfunding generator retargeted to authority packs (`.txt` extracts retained); deleted byte-identical duplicate `GN-401-2026-Accreditation-Regulations-Commencement-GG-8948.pdf.txt` (kept `CRAN-GN-401-…pdf.txt`). Sources on disk after delete: 59 files (60 − 1 duplicate).


## 5. Full read evidence (Phase 1)

Every assigned extract and start-here document must be Agent-Read in contiguous ≤500-line chunks covering 1..N. Progress is tracked in `docs/reference/_inventory/agent_read_progress.json` and `docs/reference/_inventory/FULL_READ_EVIDENCE.md`. Scripted hashing alone does not satisfy this gate.

| Metric | Value |
|---|---|
| Agent-read complete files | 47 / 47 |
| Chunks still needed | 0 |
| Pack body checks (instruments) | **31/31 MATCH** (BON/NAMFISA/CRAN/NAMRA/ETA/FIA verbatim vs `sources/*.txt`; DPA has binary only, no extract) |
| NAMPOST pointer | `sandbox-research/canon/NAMPOST_SANDBOX.md` points to `nampost_platform/docs/NAMPOST_SANDBOX.md` which is **MISSING**; workspace-root `NAMPOST_SANDBOX.md` is a redirect stub only. Gap recorded; text not invented. |
| Binary-without-extract | `Namibia_DPA-Bill.pdf`, `Namibia-Financial-Institutions-Supervisory-Authority-Act-3-of-2021.pdf` (gap recorded; text not invented) |

Per-file Agent Read coverage:

| Path | Lines | Chunks | Status | Coverage |
|---|---:|---:|---|---|
| `buffr-ai/buffrsandbox/docs/reference/sources/Accreditation-Regulations-GN-953-2025.pdf.txt` | 2202 | 5 | agent_read_complete | 1-2202 |
| `buffr-ai/buffrsandbox/docs/reference/sources/BoN-FinTech-Innovations-Regulatory-Framework-2022.txt` | 732 | 2 | agent_read_complete | 1-732 |
| `buffr-ai/buffrsandbox/docs/reference/sources/CRAN-GN-401-2026-Accreditation-Regulations-Commencement.pdf.txt` | 35 | 1 | agent_read_complete | 1-35 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Crowdfunding-Guidelines-12Dec-2025.pdf.txt` | 1087 | 3 | agent_read_complete | 1-1087 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Electronic-Signature-Regulations-GN-335-2025.pdf.txt` | 579 | 2 | agent_read_complete | 1-579 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Electronic-Transactions-Act-4-of-2019-LAC-annotated.pdf.txt` | 1997 | 4 | agent_read_complete | 1-1997 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Electronic-Transactions-Act-4-of-2019.pdf.txt` | 2001 | 5 | agent_read_complete | 1-2001 |
| `buffr-ai/buffrsandbox/docs/reference/sources/FIA-Regulations-2015.pdf.txt` | 2920 | 6 | agent_read_complete | 1-2920 |
| `buffr-ai/buffrsandbox/docs/reference/sources/FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf.txt` | 2467 | 5 | agent_read_complete | 1-2467 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf.txt` | 18126 | 37 | agent_read_complete | 1-18126 |
| `buffr-ai/buffrsandbox/docs/reference/sources/GN-182-2026-ETA-s20-Ch5-Commencement-GG-8949.pdf.txt` | 1954 | 4 | agent_read_complete | 1-1954 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Government-Gazette-Levy-Imposition.pdf.txt` | 392 | 1 | agent_read_complete | 1-392 |
| `buffr-ai/buffrsandbox/docs/reference/sources/NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx.txt` | 1063 | 3 | agent_read_complete | 1-1063 |
| `buffr-ai/buffrsandbox/docs/reference/sources/NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx.txt` | 246 | 1 | agent_read_complete | 1-246 |
| `buffr-ai/buffrsandbox/docs/reference/sources/NPS-Legal-Framework.pdf.txt` | 290 | 1 | agent_read_complete | 1-290 |
| `buffr-ai/buffrsandbox/docs/reference/sources/NamRA-Annual-Report-2023-4.pdf.txt` | 5815 | 12 | agent_read_complete | 1-5815 |
| `buffr-ai/buffrsandbox/docs/reference/sources/NamRA-Strategic-Plan-2021-2026.pdf.txt` | 1296 | 3 | agent_read_complete | 1-1296 |
| `buffr-ai/buffrsandbox/docs/reference/sources/National Root CA KI 14 Sep 2026.pdf.txt` | 103 | 1 | agent_read_complete | 1-103 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PKI GOVERNANCE LZ 14 SEP 2026.pdf.txt` | 496 | 1 | agent_read_complete | 1-496 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-1-Licensing-2026.pdf.txt` | 1613 | 4 | agent_read_complete | 1-1613 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-11-Interchange.pdf.txt` | 803 | 2 | agent_read_complete | 1-803 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-12-Operational-Cybersecurity.pdf.txt` | 632 | 2 | agent_read_complete | 1-632 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-13-FMI-Designation.pdf.txt` | 701 | 2 | agent_read_complete | 1-701 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-3-E-Money.pdf.txt` | 772 | 2 | agent_read_complete | 1-772 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-4-Card-Transactions.pdf.txt` | 463 | 1 | agent_read_complete | 1-463 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-6-PSO-Authorisation.pdf.txt` | 1282 | 3 | agent_read_complete | 1-1282 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSD-8-Administrative-Penalties.pdf.txt` | 1187 | 3 | agent_read_complete | 1-1187 |
| `buffr-ai/buffrsandbox/docs/reference/sources/PSMA-2023.pdf.txt` | 2551 | 6 | agent_read_complete | 1-2551 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf.txt` | 657 | 2 | agent_read_complete | 1-657 |
| `buffr-ai/buffrsandbox/docs/reference/sources/VAT-Act-2000.pdf.txt` | 6343 | 13 | agent_read_complete | 1-6343 |
| `buffr-ai/buffrsandbox/docs/reference/sources/Virtual-Assets-Act.pdf.txt` | 3487 | 7 | agent_read_complete | 1-3487 |
| `sandbox-research/canon/README.md` | 11 | 1 | agent_read_complete | 1-11 |
| `sandbox-research/canon/GLOBAL_SANDBOX_RESEARCH.md` | 3182 | 7 | agent_read_complete | 1-3182 |
| `sandbox-research/canon/SANDBOX_PRD_COMPLETE.md` | 9318 | 19 | agent_read_complete | 1-9318 |
| `sandbox-research/canon/NAMPOST_SANDBOX.md` | 9 | 1 | agent_read_complete | 1-9 |
| `sandbox-research/canon/sandbox.md` | 29073 | 59 | agent_read_complete | 1-29073 |
| `sandbox-research/nayaone/README.md` | 33 | 1 | agent_read_complete | 1-33 |
| `sandbox-research/nayaone/analysis/NAYAONE_ANALYSIS_FOR_NAMIBIA_SANDBOX.md` | 728 | 2 | agent_read_complete | 1-728 |
| `sandbox-research/nayaone/deepened/SYNTHESIS.md` | 39 | 1 | agent_read_complete | 1-39 |
| `sandbox-research/nayaone/deepened/MANIFEST.md` | 92 | 1 | agent_read_complete | 1-92 |
| `sandbox-research/refero/README.md` | 14 | 1 | agent_read_complete | 1-14 |
| `sandbox-research/refero/REFERO_UI_UX_GUIDE.md` | 491 | 1 | agent_read_complete | 1-491 |
| `buffr-ai/reglens/reglens/docs/bon_fintech_youth_programme_note.md` | 202 | 1 | agent_read_complete | 1-202 |
| `buffr-ai/reglens/reglens/docs/concept_note.md` | 269 | 1 | agent_read_complete | 1-269 |
| `buffr-ai/reglens/reglens/docs/national-sandbox-framework.md` | 1695 | 4 | agent_read_complete | 1-1695 |
| `buffr-ai/reglens/reglens/docs/quality_goals.md` | 306 | 1 | agent_read_complete | 1-306 |
| `buffr-ai/reglens/reglens/docs/thesis.md` | 585 | 2 | agent_read_complete | 1-585 |

## Research → requirement links (2026-11-10 readiness pass)

| Source | Finding | Requirement | Implementation | Test / result | Limit |
|---|---|---|---|---|---|
| GLOBAL_SANDBOX_RESEARCH + PRD DEC-32 | Simulation ≠ permanent disconnect; modes must not silently switch | Fail-closed connection modes; readiness register | `connection-mode.ts`; `simulator_readiness` / 0225 | auth 10/10; guard:simulator-readiness 31 | Partner/live not activated; institution scenario reviewers blank |
| NISS / RTGS mental model in PRD | Liquidity/gridlock exists at service queue | Document service-level only | `niss-service` liquidity | liquidity 8/8 | Not national system-wide liquidity |
| DEC-28 / SECURITY network notes | HTTP_PROXY bypass | Prepare adversarial harness; defer deploy | `workspace-egress-adversarial-harness.mjs` | prepare-only exit 0 | CRAN hand-over unconfirmed; no runtime isolation claim |
| National framework proposal (`national-sandbox-framework.md`) | Brand-agnostic proposal ≠ Buffr live connection | Keep framework / Buffr simulation / institution test / live distinct | PRD Progression + readiness rows | docs updated | No licence or connection from framework alone |

