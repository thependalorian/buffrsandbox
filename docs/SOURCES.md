---
status: canonical
owner: Product owner
last_reviewed: 2026-10-14
supersedes: 
superseded_by:
---

# SOURCES

Every source the project rests on, where it lives, and which canonical document uses it. Sources do not override canon: a source informs a canonical document, and the canonical document wins. Local copies are under `docs/reference/sources/` (regulator PDFs and text extracts); a `.txt` file beside a PDF or DOCX is its text extract.

## 1. Regulator and statute sources (local)

| File in `docs/reference/sources/` | What it is | Used by |
|---|---|---|
| `Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf` (+ `.txt`) | NAMFISA Cohort 2 sandbox process for crowdfunding and peer-to-peer lending | PRD, UX_FLOWS (application journey), DATABASE (NAMFISA process tables) |
| `FIA-Regulations-2015.pdf` (+ `.txt`) | Financial Intelligence Regulations (GN 3 of 2015, as amended), from the Legal Assistance Centre annotated statutes | DATABASE (`fia_obligation`), financial-intelligence-service |
| `Crowdfunding-Guidelines-12Dec-2025.pdf` (+ `.txt`) | NAMFISA crowdfunding guidelines | PRD, GOVERNANCE |
| `NAMFISA-Regulatory-Sandbox-Cohort-2-Application-Form.docx` (+ `.txt`) | NAMFISA application form | PRD, UX_FLOWS, DATABASE (`sandbox_application_items`) |
| `../../../GLOBAL_SANDBOX_RESEARCH.md`, `../../../NAYAONE_ANALYSIS_FOR_NAMIBIA_SANDBOX.md` (workspace root) | AI-written April 2026 research drafts on the FCA, MAS, ASIC, ADGM and HKMA sandboxes and on NayaOne. Unsourced; fees, success rates and portal structures in them are not authority | Design ideas only; no number from them is used |
| `../../../sandbox.md` (workspace root) | Bundle of 35 source files: NAMFISA note (three copies), BoN FinTech Innovations Regulatory Framework (3 October 2022), Electronic Transactions Act, Open Banking Standards, NAMQR Standards v5.0, PSMA 2023, Payment System Notice No. 2, PSD-1, 3, 4, 6, 7, 8, 9, 11, 12, 13, Virtual Assets Act, Lancr SOC 2 files, then two draft PRDs | PRD (BoN framework, migration 0130), DATABASE (migration 0131 periods), qr-service (NAMQR) |
| `NAMFISA-Regulatory-Sandbox-Guidance-Note-for-Microlending-Cohort.docx` (+ `.txt`) | NAMFISA seven-stage microlending guidance note | PRD (migration 0077), DATABASE (stage and cap configuration) |
| `Financial-Institutions-and-Markets-Act-2021-Act-No.-2-of-2021.pdf` (+ `.txt`) | FIMA 2021 | PRD, GOVERNANCE |
| `Namibia-Financial-Institutions-Supervisory-Authority-Act-3-of-2021.pdf` | NAMFISA Act (no text extract yet) | GOVERNANCE |
| `FINANCIAL-INTELLIGENCE-ACT-13-OF-2012.pdf` (+ `.txt`) | Financial Intelligence Act | PRD (financial-intelligence tooling), SECURITY |
| `Government-Gazette-Levy-Imposition.pdf` (+ `.txt`) | Levy imposition gazette | PRD, DATABASE (economics tables) |
| `Namibia_DPA-Bill.pdf` | Data Protection Bill (draft) | SECURITY, DATABASE (retention and deletion) |
| `National Root CA KI 14 Sep 2026.pdf` (+ `.txt`) | CRAN national Root CA presentation | PRD (DigiNam), ARCHITECTURE (`pki`, `certificate`, `esignature`) |
| `PKI GOVERNANCE LZ 14 SEP 2026.pdf` (+ `.txt`) | CRAN PKI governance presentation | PRD (DigiNam), GOVERNANCE |

Only the PDFs and DOCX files are the source; the `.txt` extracts are convenience copies and may contain extraction errors.

## 2. Internal and external reference projects

| Source | Location | Role | Runtime dependency? | Used for |
|---|---|---|---|---|
| POL / Zena PRD | `../../POL/zenaprd.md` | Pattern source | No | DPI, proof of life, consent, data architecture, NPRS and NSA simulation (gap G-023) |
| Buffr AIS Platform Guide | `../../../buffr-connect/BUFFR_AIS_PLATFORM_GUIDE.md` (retired project) | Reference implementation | No | OIDC and AIS patterns |
| Bank Simulators Guide | `../../../buffr-connect/BANK_SIMULATORS_GUIDE.md` (retired project) | Reference | No | Bank-specific adapter patterns |
| RegLens workspace | `../reglens/` | Port-source reference only; not a separate product | No | Corpus, finding and review patterns (`reglens-service`) |
| RegLens thesis | `../reglens/reglens/docs/thesis.md` | Rationale | No | PRD (sludge), SECURITY (AI controls) |
| RegLens quality standards | `../reglens/reglens/docs/quality_goals.md` | Quality bar | No | TESTING, SECURITY (AI controls) |
| National Sandbox Framework | `../reglens/reglens/docs/national-sandbox-framework.md` | Regulator-facing framework; keep consistent with PRD | No | PRD |
| Global Sandbox Research | `../../GLOBAL_SANDBOX_RESEARCH.md` | Market and design precedent | No | PRD (competitive landscape) |
| Digital Banking Masterclass | `../../DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` | Platform doctrine (ledger, reconciliation, rails) | No | DATABASE, DESIGN_SYSTEM section 4b |
| Namibia payment system determinations research | `../../Namibia_Payment_System_Determinations_Research_2026.md` | Regulatory baseline | No | PRD, GOVERNANCE |
| Buffr Security Standard (rev 3) | `../BUFFR_SECURITY_STANDARD.md` | **Binding standard** | No | SECURITY, DATABASE |
| Buffr SOC 2 programme | `../BUFFR_SOC2_PROGRAMME.md` | Controls and evidence programme | No | SECURITY, GOVERNANCE |
| Buffr ID and domains | `../BUFFR_ID_AND_DOMAINS.md` | Canonical hostnames, Buffr ID | No | ARCHITECTURE, OPERATIONS |
| Account deletion and retention guide | `../ACCOUNT_DELETION_DATA_ERASURE_RETENTION_GUIDE.md` | Deletion model | No | DATABASE section 13 |
| Vibe Coding Blueprint | `../The_Vibe_Coding_Blueprint.pdf` | Documentation canon pattern | No | This documentation set (AGENTS) |
| System design master guide | `../../SYSTEM_DESIGN_MASTER_GUIDE.md` | House tie-breaker for design disputes | No | ARCHITECTURE |

Buffr Sandbox must not depend on any of these at runtime unless the owner approves it in `docs/DECISIONS.md`.

## 3. Abbreviations deliberately left out

"IPN" is named in the consolidation brief as an abbreviation with no known expansion. A search of `docs/`, `apps/*/src` and `BUFFR_ID_AND_DOMAINS.md` finds no use of it, so no table, service, route or document uses it. It stays out of canon until a source defines it (owner: Product owner, DEC-10).
