---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_regulatory_nampost_smartcard_form_index
tier: tier_b_consumer_education
audience: personal
topic_code: regulatory_reference
bian_business_area: Risk & Compliance
bian_service_domain: Regulatory Compliance
handoff: Nearest Post Office; NamPost head office 061 201 9311
surface_id:
  - surface.knowledge_answer
source_note: nampost smartcard form index — from mba-agent (cleaned for sandbox consumed) (extract consumed into the sandbox corpus)
crawled_at: 2026-11-09
currency_code: NAD
legal_basis: ETA_4_2019
chunk_hint: heading; FAQ Q+A together; tables whole; 300-500 tokens
embed: false
embed_reason: "blank form or application: no rules to retrieve"
---
# nampost smartcard form index — from mba-agent (cleaned for sandbox consumed)

Regulatory / framework context. Not fee authority. Buffr Sandbox fidelity overrides any full-SOE runtime claim.
Original project path retained only in this header note (mba-agent regulatory namibia).

---

# NamPost SmartCard / postal financial instrument index (reference)

Read-only pointer for NamPost partner replica and pay-point disbursement flows.

| Instrument | POL touchpoint | Status |
|------------|----------------|--------|
| SmartCard pay-point disbursement | `POST /v1/pos/pay-point/disburse`, `postal_core_ref` on payroll lines | Shipped (MOU simulator + postal-core smoke) |
| Postal savings account linkage | Partner `nampost-api` ASPSP | Replica web under `apps/partners/nampost-web` |

Regulatory framing: `nampost_postal_financial_innovation_framework.md`.

Operator SmartCard application PDFs: retain in document vault; do not commit binaries to git.
