---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_mynampost_digital
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: MyNamPost; eBranch; Project Sky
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


# MyNamPost digital banking — NamPost

## How to start

1. Hold a NamPost SmartCard / Savings Bank relationship.
2. Enrol on MyNamPost via official App Store or Google Play listings, or use Internet Banking as published.
3. For over-the-counter EFT, visit the nearest Post Office.
4. In Buffr Sandbox, use synthetic `NAMPOST` APIs instead — the live app is not hosted here.

## Who can use

NamPost Savings Bank customers with SmartCard / investment accounts. Other-bank customers do not need MyNamPost to **pay into** a SmartCard: they select Namibia Post Ltd, enter 911/922 account numbers, and use branch code **886-000**.

## What you can do

Published EFT capabilities:
- Transfer to other NamPost clients
- Move funds to Savings Pockets
- Send money to commercial banks in Namibia
- Receive interbank payments onto SmartCard (911/922)
- Use NAMPAY for faster turnaround vs legacy paths

**Timing**
- Weekdays before 14:00 and Saturdays before 09:00 → same-day reflection when within cut-off
- After cut-off or Sundays → next business day

## Security

- Download MyNamPost only from official stores
- Never share PIN/OTP with callers claiming to be NamPost
- Prefer CoP checks before first-time beneficiaries (sandbox `/cop` Live for demos)
- Report suspected fraud via Post Office / tip-off channels

## Fee notes (digital-related)

From Financial Services Fees 2025/26:
- Beneficiary payments digital registration: free
- Monthly fee row: free / N$10.17 as published
- Other-bank ATM balance enquiry: N$1.60
- Other-bank ATM withdrawal: N$7.20 + N$13.70 per N$500 (max N$35)

## Sandbox fidelity note

MyNamPost is Documented-gap as a runtime. AIS/PIS/CoF/CoP are Live for `NAMPOST`.

## How to receive EFT onto a SmartCard (other-bank payer)

1. On the payer’s online banking or mobile app, select Namibia Post Ltd as the recipient bank.
2. Enter the SmartCard number starting with 911 or 922.
3. Enter the amount.
4. Complete the payer bank’s standard EFT process.
5. Use universal branch code 886-000 where the payer bank asks for a branch code.

## Cut-off reprint

| Window | Same-day reflection |
|---|---|
| Weekdays before 14:00 | Yes, when within cut-off |
| Saturdays before 09:00 | Yes, when within cut-off |
| After cut-off or Sundays | Next business day |

Business clients: Same Day and Dated Services at local Post Office (published).

## Digital-related fees reprint (Financial Services Fees 2025/26)

| Item | Fee |
|---|---|
| Beneficiary payments digital registration | Free (where published free) |
| Monthly fee row (published dual cell) | Free / N$10.17 |
| Other-bank ATM balance enquiry | N$1.60 |
| Other-bank ATM withdrawal | N$7.20 + N$13.70 per N$500 (max N$35) |
| First SmartCard issue | Free |
| Lost/damaged card admin | N$155.00 |
| Traderoot monthly fee | N$26.00 |
| Unmigrated SAP monthly management | N$37.45 |
| Service fee monthly | N$3.50 |
| Internal debit order | N$13.86 |
| Stop orders | N$13.25 |
| Debit orders | N$27.71 |
| Internal account payment | N$15.28 |
| 3rd party account payments at branches | N$27.70 |
| Transfer savings ↔ transactional | N$4.00 one way / no fee the other as published |
| POS / swipe sale transaction fee | N$6.15 |

## Security reprint

- Download MyNamPost only from official app stores.
- Never share PIN/OTP with callers claiming to be NamPost.
- Prefer CoP checks before first-time beneficiaries (sandbox `/cop`).
- Report suspected fraud via Post Office / tip-off channels (hours Documented-gap).

## Example questions

- What branch code do other banks use for NamPost SmartCard deposits?
- SmartCard numbers start with which prefixes?
- Weekday EFT cut-off time?
- Lost SmartCard admin fee?
- Is MyNamPost live in Buffr Sandbox?
