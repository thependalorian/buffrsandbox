---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_bian_ba_business_management
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Business Management
bian_service_domain: Corporate Profile; Governance
institution: NamPost
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Self-contained Buffr Sandbox BIAN BA pack. Facts copied from cited crawl/brochure text. Not a CBS. Not licensed advice.
source_files:
  - source_consumed/pricing/financial_services_fees_2025_2026.md
  - source_consumed/research/soe_service_landscape.md
  - source_consumed/products/smartcards.md
  - source_consumed/products/investment_products.md
  - source_consumed/products/interest_rates.md
  - source_consumed/products/funeral_cover.md
  - source_consumed/products/money_orders.md
  - source_consumed/channels/internet_banking_mobile_app.md
  - source_consumed/channels/banking_details.md
  - source_consumed/channels/social_cash_grant.md
  - source_consumed/customers/faq.md
  - source_consumed/products/treasury.md
  - source_consumed/products/about_financial_services.md
  - source_consumed/channels/third_party_payments.md
  - source_consumed/MANIFEST.md
  - source_consumed/products/insurance_offerings_hub_teaser.md
last_reviewed: 2026-11-09
embed: false
---


# Business Management — NamPost

## Corporate Profile

- **Legal / brand:** Namibia Post Limited (NamPost); NamPost Savings Bank for financial services.
- **Establishment framing:** Posts and Telecommunications Companies Establishment Act, Act 17 of 1992 (published treasury page).
- **Role:** Universal postal operator and major non-bank financial services provider in Namibia.
- **Sandbox org seed:** `nampost-bank` (`institution_code=NAMPOST`).
- **Sandbox role:** Host bank pack / mock ASPSP — **not** a full postal operator runtime.
- **Supervisors (sludge context):** Bank of Namibia for banking/NPS; CRAN often relevant for postal Chapter VII / MoU contexts.
- **Published HQ:** 175 Independence Avenue, Windhoek; Tel (+264) 61 201 9311.

### Published operating context (research — Documented, not simulated)

FY 2024 framing from research landscape: ~N$1.12B revenue; ~N$58.2M profit before tax; ~1.8M customers; ~N$6.2B deposits; 180+ post offices / 147 branches; 2,000+ staff; Financial Services ~78% revenue, Mail & Logistics ~20%, Digital & Third-Party ~2%.

Governance departments named publicly include Office of the CEO, Financial Services, Mail & Logistics, Retail Channel, Internal Audit, Risk Management, Human Resources, Information Technology, Finance, Marketing and Communications, Legal Services Compliance & Governance.

## Out of scope

- NamPost Board / EXCO decision rights inside Buffr Observation Deck
- Procurement bids/RFQs, vacancies, philately shop operations
- Full SOE annual-report accounting inside the synthetic ledger
- Mail/courier P&L simulation

Buffr Sandbox provides synthetic ASPSP + shared OB rails only.

## Ownership and mandate (published framing)

NamPost is a State-Owned Enterprise with a universal service obligation for postal services and a Savings Bank financial-services mandate under BoN supervision for deposits. The Buffr Sandbox pack models only the ASPSP / postal-bank slice required for open-banking demos.

## What builders should tell supervisors

- Seeded products: five rows only
- Live APIs: AIS, PIS, CoF, CoP, sandbox bank payment endpoints, card auth stub
- Documented-gap: mail/courier, MyNamPost runtime, PostFin credit, full branch graph, grant cash logistics
- Legal basis tag on BA files: ETA_4_2019

## Governance handoff

Public department list (Office of the CEO through Legal/Compliance) is for orientation. Sandbox workflows do not assign tickets to those departments.

## Published identity markers

| Marker | Value |
|---|---|
| Brand | NamPost |
| Banking slice | Savings Bank / SmartCard ASPSP |
| Sandbox code | NAMPOST |
| Universal branch code | 886-000 |
| SmartCard prefixes | 911 / 922 |
| Fee schedule | Financial Services Fees 2025/26 |
| Legal basis tag | ETA_4_2019 |

## What Buffr Sandbox is not

- Not live MyNamPost hosting
- Not a BoN licence claim for NamPost
- Not mail/courier tariff runtime
- Not PostFin credit underwriting
- Not full SOE annual-report ledger

## Fee-year posture

Newest banking fee authority in this pack: Financial Services Fees 2025/26. Prefer it over older marketing pages when amounts conflict.

## Example questions

- Sandbox institution code for NamPost?
- Universal branch code for SmartCard deposits?
- Which fee schedule year does this pack use?
- Is mail/courier in the banking BA pack?

