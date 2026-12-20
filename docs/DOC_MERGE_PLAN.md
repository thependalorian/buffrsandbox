---
status: audit
owner: Platform lead
last_reviewed: 2026-12-20
supersedes:
superseded_by:
---

# Documentation merge plan

This plan lists the non-canonical markdown files under `docs/` and the canonical file each should merge into. Canonical files are the 12 listed in `scripts/doc-canon-check.mjs`: PRD, ARCHITECTURE, DATABASE, API, APP_FLOW, DESIGN_SYSTEM, SECURITY, TESTING, AGENTS, IMPLEMENTATION_PLAN, GAPS, SOURCES.

Merging reduces duplication and keeps one source of truth. Until a merge is done, the source file stays in place with status `reference` or `audit`.

## Merge candidates

| Source file | Target canonical file | Reason |
|---|---|---|
| `HEALTH_DATA_INFRASTRUCTURE.md` | `DATABASE.md`, `ARCHITECTURE.md` | Table and service ownership detail for the health vertical belongs in the schema and architecture docs. |
| `INSURANCE_HEALTH_WEALTH_ENHANCEMENT_PLAN.md` | `IMPLEMENTATION_PLAN.md`, `GAPS.md` | Phase plan and gap register entries (G-103 to G-110) belong in the implementation plan and gap index. |
| `NAMPOST_COMMERCE_LOGISTICS_ARCHITECTURE.md` | `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md` | NamPost vertical design and gap mapping (G-111 to G-120) belong in architecture and implementation plan. |
| `NAMIBIA_INTEROPERABLE_DIGITAL_ECONOMY.md` | `PRD.md`, `ARCHITECTURE.md` | Vision, ecosystem and strategy content belongs in the product requirements and architecture docs. |
| `COMMUNICATION_AND_PITCH_GUIDE.md` | `PRD.md`, `SOURCES.md` | Messaging and source references belong in product requirements and sources. |
| `COMPUTE_PLANE_TARGET.md` | `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md` | Compute plane design and migration belong in architecture and implementation plan. |
| `DELETION_ACTION_STUBS.md` | `DATABASE.md`, `SECURITY.md` | Deletion workflow and security controls belong in schema and security docs. |
| `EMTECH_COMPARISON_AUDIT.md` | `ARCHITECTURE.md` | Comparison audit findings belong in architecture or an audit subfolder. |
| `FRONTEND_EXPERIENCE_SPEC.md` | `APP_FLOW.md`, `DESIGN_SYSTEM.md` | Frontend flows and design rules belong in app flow and design system docs. |
| `OWNER_BLOCK_RESOLUTION.md` | `GAPS.md`, `IMPLEMENTATION_PLAN.md` | Owner-blocked items and resolutions belong in the gap index and implementation plan. |
| `PRIVILEGED_ACCESS_MATRIX.md` | `SECURITY.md` | Access matrix belongs in security doc. |
| `PYTHON_STANDARD_ALIGNMENT.md` | `AGENTS.md`, `TESTING.md` | Standards and test rules belong in agent and testing docs. |
| `SYNTHETIC_DATA_ENGINE.md` | `DATABASE.md`, `ARCHITECTURE.md` | Synthetic data engine design belongs in schema and architecture docs. |

| `BUFFR_SANDBOX_OWNER_BLOCK_RESOLUTION_PLAN.md` (root) | `GAPS.md`, `IMPLEMENTATION_PLAN.md` | Owner-block resolution and systems execution plan belongs in the gap index and implementation plan. |
| `BUFFR_SANDBOX_IMPLEMENTATION_WORK_ORDER.md` (root) | `IMPLEMENTATION_PLAN.md` | Work order content belongs in the implementation plan. |
| `BUFFR_SANDBOX_HEALTH_VERTICAL_FULL_IMPLEMENTATION_WORK_ORDER.md` (root) | `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md` | Health vertical work order belongs in the implementation plan and architecture docs. |
| `tree.md` (root) | `ARCHITECTURE.md` | Repository tree listing belongs in architecture or is regenerated on demand. |

## What Buffr Sandbox still needs (open gaps and proposed capabilities)

### Open gaps (G-001 to G-120)

The full register is in `docs/GAPS.md`. Summary of still-open high-impact items:

- G-005: conformance view definitions (owner-blocked; 3 verify failures cannot close without owner decision).
- G-113 to G-120: NamPost vertical (merchant and commerce integration, inventory and warehousing, shipment management, fleet and transport, last-mile delivery and pickup, international trade and customs integration, returns and financial settlement, CRAN postal and courier licensing).
- G-108: claim fraud detection implemented (migration 0296, routes, UI, tests pass) but gap stays OPEN until owner closes it.

### Proposed capabilities not yet implemented

From the audit in `docs/NAMIBIA_INTEROPERABLE_DIGITAL_ECONOMY.md`:

- National data exchange simulator.
- Enterprise AI gateway simulator.
- AI vendor governance.
- MCP and agent governance.
- Agentic commerce and payment simulator.
- Regulatory knowledge graph (reglens-service exists; no graph confirmed).
- Data clean-room simulator.
- Verifiable credentials (partial: certificate-service, pki-service).
- Interoperability conformance centre.
- Digital trust and assurance (partial).
- Horizontal Interoperability, Data and AI Governance Layer.

### Merge order

Merge one source file at a time. After each merge, update the source file status to `superseded` with `superseded_by` pointing at the target, run `node scripts/doc-canon-check.mjs`, and commit. Do not delete the source file until the merge is verified.
EOF
echo done