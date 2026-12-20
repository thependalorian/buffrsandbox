---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_bian_ba_operations
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Operations
bian_service_domain: Clearing And Settlement; Payment Order; Customer Billing; G2P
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


# Operations — NamPost

## Rules for this file

- Embed published payment and billing facts; do not invent NAD fees.
- Sandbox clearing is synthetic shared rails — not live Namclear/IPS connectivity.
- Mail/courier ops: Documented-gap for ASPSP pack.
- G2P MoF grant ops: Documented-gap beyond seeded account category.

## Clearing And Settlement (Buffr Sandbox rails)

| Stream | Surface |
|---|---|
| On-us | `/bank/:institution/payments` ledger debit |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` |
| INSTANT | `/pis` → `/ips` → `/niss` |
| CoF | `/cof` |
| CoP | `/cop` |

### Bank-published payment facts (NamPost)

- NAMPAY participant; sort / branch code **886-000**
- SmartCard receive numbers **911… / 922…**
- EFT channels: Online Banking, MyNamPost app, over-the-counter at Post Office
- Cut-offs: weekdays before 14:00; Saturdays before 09:00; after cut-off / Sunday → next business day
- SWIFT outward/inward: min N$300 max N$760 (FS Fees 2025/26)

### Postal orders / money orders

Published as instruments for sending money by mail or paying parties without bank accounts. **Documented-gap** as sandbox payment rails — not mapped to `/pis` streams.

## Operational Services / Customer Billing

Full Financial Services Fees 2025/26 remount:

## FINANCIAL SERVICES FEES 2025/26

| Transaction Description | Fee |
|---|---|
| Call Account | |
| First N$2000 Cash Deposit Per Month | No Charge |
| Cash Deposit Fee ( > N$2000) | N$1.78/100 max N$3,450 |
| Investment Statement Fee Other Than Normal Monthly | N$1 per page |
| Premature Investment Withdrawal Penalty Fee | 1.15% on Withdrawal Amount |
| Swift Payments | |
| Outward Payments | Min of N$300 and maximum of N$760 |
| Inward Payments | Min of N$300 and maximum of N$760 |
| SmartCards — Card Fees | |
| First Issue Of Card | Free |
| Lost/Damaged Card Admin Fee | N$155.00 |
| Closing Of Accounts | |
| All Card Accounts | Free |
| Account Closures - Estate | N$140.00 |
| Management Fee (Monthly) | |
| Traderoot Monthly Fee | N$26.00 |
| Unmigrated SAP Monthly Management Fee | N$37.45 |
| Service Fee - Monthly | N$3.50 |
| Statement (Other than Normal) | N$1 per page |
| Cash Deposit Fees — Individuals | |
| Cash Deposit Fee ( N$1 - N$1000) | N$0.80/N$100 |
| Cash Deposit Fee ( N$1000 - More) | N$1.58/N$100 max N$3,450 |
| Cash Deposit Fees — Business Accounts | |
| Cash Deposit Fee | N$2.14/N$100 max N$5,750 |
| Cash Withdrawal Fees | |
| Cash Withdrawal Fee (In Branch) | 2.45% of amount with a min. of N$21.36 and max of N$400 |
| Other Services | |
| Internal Debit Order | N$13.86 |
| Stop Orders | N$13.25 |
| Debit Orders | N$27.71 |
| NamPost Account To NamPost Account | |
| Internal Account Payment | N$15.28 |
| 3rd Party Account Payments at NamPost Branches | N$27.70 |
| (includes transfers from NamPost Investment Accounts to other commercial bank accounts for interest payments and other EFT transfers) | |
| Transfers | |
| Transfer between Savings and Transactional Accounts | N$4.00 |
| Transfer between Transactional and Savings Accounts | no fee |
| Sale Transaction Fee | |
| Transaction Fee on Sales (POS/SWIPE) | N$6.15 |
| CashBack Transactions | N$6.00 |
| Enquiries | |
| Balance Enquiry at NamPost Branches | N$1.61 |
| Mini Statement at NamPost Branches | N$1.61 |
| Bank Confirmation Letter Business | N$10.70 |
| Bank Confirmation Letter Individual | N$5.35 |
| ATM Transactions | |
| Withdrawal at other bank's ATM | N$7.20 plus N$13.70 per N$500 with a maximum of N$35 |
| Beneficiary Payments (Digital Channels) | |
| Registration | free |
| Monthly fee | free / N$10.17 (as published on schedule row) |
| Non-Financial Transactions | |
| Balance enquiry at other bank's ATM | N$1.60 |
| Wage Fee | |
| Processing fee (Salary and Others) | N$25.52 |
| Pensioners | N$17.50 |


### Billing themes for operations RAG

**Cash**
- Individual deposit tiers N$0.80 / N$1.58 per N$100
- Business deposit N$2.14 per N$100 (max N$5,750)
- Branch withdrawal 2.45% (min N$21.36, max N$400)

**Payments**
- Internal account payment N$15.28
- 3rd party at branches N$27.70
- Debit order family N$13.86 / N$13.25 / N$27.71
- Savings↔Transactional transfer asymmetry N$4.00 vs free

**Cards / POS**
- POS N$6.15; CashBack N$6.00; lost card N$155.00

**Digital beneficiary**
- Registration free; monthly fee free / N$10.17 as published schedule row

**Wage**
- Processing N$25.52; Pensioners N$17.50

## G2P / Social Cash Grant operations

Published: NamPost administers Social Cash Grant with Ministry of Finance; payments at post offices or mobile teams; schedules by grant type; radio/SMS/community notices. Sandbox seeds **Social Grant Disbursement Account** only — not MoF batch files, PoP cash logistics, or mobile-team calendars.

## GAPs

- ### GAP — Real-time NAMPAY settlement windows beyond published cut-offs
- ### GAP — Cheque product (news framing of cheque discontinuation — not seeded)
- ### GAP — Mail/courier claim and compensation workflows
- Loan amortization Documented-gap (no credit products seeded)
- Card issuance lifecycle Documented-gap (`/card` auth only)

## Example questions

- What sandbox rail does INSTANT use for NamPost?
- What is the Saturday EFT cut-off?
- How much is a branch cash withdrawal fee?
- How much is an internal NamPost account payment?
- Is Social Cash Grant fully simulated?
- What is the SWIFT outward payment fee band?

## Payment orchestration scenarios (sandbox)

### Scenario 1 — On-us SmartCard to SmartCard
Debit payer synthetic account; credit payee; apply internal account payment fee **N$15.28** when modelling published OTC pricing. Sandbox may waive or post fee rows depending on demo configuration — cite the published fee when answering customers about live NamPost pricing.

### Scenario 2 — EnCR / EnDo to another Namibian bank
`/pis` initiates; Namclear ACH simulation; NISS settlement simulation. Customer-facing cut-off guidance still uses published weekday 14:00 / Saturday 09:00 rules for expectation setting.

### Scenario 3 — INSTANT
`/pis` → `/ips` → `/niss`. Do not promise real IPS finality outside the sandbox.

### Scenario 4 — CoF / CoP
`/cof` returns funds confirmation without exposing full balances beyond API contract. `/cop` performs name match on synthetic beneficiaries.

### Scenario 5 — Cash deposit at counter
Apply individual or business cash deposit tiers from FS Fees 2025/26. Call Account first N$2,000/month free.

### Scenario 6 — POS purchase
Transaction fee on sales N$6.15; CashBack N$6.00 if modelled.

### Scenario 7 — Wage file
Processing fee N$25.52 (pensioners N$17.50). Not a full payroll engine in sandbox.

## Billing matrix remount (operations desk)

| Code-like label | Description | Fee |
|---|---|---|
| CD-IND-LOW | Individual cash deposit N$1–1000 | N$0.80/N$100 |
| CD-IND-HIGH | Individual cash deposit N$1000+ | N$1.58/N$100 max N$3,450 |
| CD-BIZ | Business cash deposit | N$2.14/N$100 max N$5,750 |
| CW-BR | Branch cash withdrawal | 2.45% min N$21.36 max N$400 |
| TR-S2T | Savings to transactional transfer | N$4.00 |
| TR-T2S | Transactional to savings transfer | no fee |
| PAY-INT | Internal account payment | N$15.28 |
| PAY-3P | Third-party payment at branch | N$27.70 |
| DO-INT | Internal debit order | N$13.86 |
| DO-STOP | Stop order | N$13.25 |
| DO-EXT | Debit order | N$27.71 |
| POS | POS/SWIPE | N$6.15 |
| CB | CashBack | N$6.00 |
| ATM-WD | Other-bank ATM withdrawal | N$7.20 + N$13.70/N$500 max N$35 |
| ATM-BAL | Other-bank ATM balance | N$1.60 |
| BR-BAL | Branch balance enquiry | N$1.61 |
| BR-MINI | Branch mini statement | N$1.61 |
| LTR-IND | Confirmation letter individual | N$5.35 |
| LTR-BIZ | Confirmation letter business | N$10.70 |
| CARD-LOST | Lost/damaged card | N$155.00 |
| SWIFT | Inward/outward | min N$300 max N$760 |
| INV-PEN | Premature investment withdrawal | 1.15% |

## Reconciliation notes

Every sandbox money movement should leave a balance_after / reconciliation artefact per Buffr fintech rules. Published NamPost fees above are customer-pricing facts for RAG — they are not automatically the sandbox ledger’s fee engine unless wired.

## Operations vs Mail/Logistics boundary

| Operations topic | Banking pack | Mail pack |
|---|---|---|
| EFT / NAMPAY / SmartCard | In scope | Out |
| Cash at post office for banking | In scope (fees) | — |
| Parcel, EMS, courier waybill | Documented-gap | Landscape BA 2 |
| Social grant cash payout logistics | Documented-gap ops | DT-03 map |

## More operations example questions

- Which fee code applies to a stop order?
- What is the max other-bank ATM withdrawal fee?
- How should INSTANT be described to a supervisor in the sandbox?
- Is a money order an On-us payment?
- What fee applies when moving money from transactional to savings?

## Customer Billing — cash and card reprints

| Item | Fee |
|---|---|
| Individual cash deposit N$1–N$1,000 | N$0.80/N$100 |
| Individual cash deposit above N$1,000 | N$1.58/N$100 max N$3,450 |
| Business cash deposit | N$2.14/N$100 max N$5,750 |
| Branch cash withdrawal | 2.45% min N$21.36 max N$400 |
| Call Account first N$2,000 deposit/month | No charge |
| Call Account above N$2,000 | N$1.78/100 max N$3,450 |
| First SmartCard / lost card | Free / N$155.00 |
| Traderoot / Unmigrated SAP / Service monthly | N$26.00 / N$37.45 / N$3.50 |
| Wage processing / pensioners | N$25.52 / N$17.50 |
| Premature investment withdrawal | 1.15% |
| SWIFT in/out | Min N$300 max N$760 |

## Clearing And Settlement (Buffr)

| Stream | Surface |
|---|---|
| On-us | `/bank/NAMPOST/payments` |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` |
| INSTANT | `/pis` → `/ips` → `/niss` |
| CoF / CoP | `/cof` / `/cop` |

Synthetic only. Cut-offs for customer EFT messaging: weekdays before 14:00 and Saturdays before 09:00 for same-day reflection when within cut-off.

## GAPs

- Real-time NAMPAY settlement windows beyond published cut-offs
- Cheque product (not seeded)
- Mail/courier claim workflows
- Social grant cash logistics

## Rules for this file

- Fee authority: Financial Services Fees 2025/26 only for NAD banking fees.
- Do not invent mail/courier tariffs into banking ops.
- Buffr rails are synthetic — not live NAMPAY/Namclear.
- Blank or unpaired cells stay Documented-gap.

## Worked billing examples

| Scenario | Result |
|---|---|
| Individual N$500 cash deposit | N$0.80×5 = N$4.00 |
| Individual N$2,000 cash deposit | N$1.58×20 = N$31.60 |
| Business N$5,000 cash deposit | N$2.14×50 = N$107.00 |
| Branch withdrawal N$500 | 2.45% = N$12.25 → min N$21.36 applies → N$21.36 |
| Other-bank ATM N$500 | N$7.20 + N$13.70 = N$20.90 |
| Transfer savings → transactional | N$4.00 |
| Transfer transactional → savings | No fee |
| Lost card | N$155.00 |
| Estate closure | N$140.00 |
| SWIFT outward N$1,000 | Between min N$300 and max N$760 — quote range; exact band Documented-gap beyond min/max |

## Ops engine labels

| Label | Fee |
|---|---|
| DEP_IND_LOW | N$0.80/N$100 |
| DEP_IND_HIGH | N$1.58/N$100 max N$3,450 |
| DEP_BIZ | N$2.14/N$100 max N$5,750 |
| WD_BRANCH | 2.45% min N$21.36 max N$400 |
| CARD_LOST | N$155.00 |
| DO_EXT | N$27.71 |
| POS | N$6.15 |
| ATM_OTHER | N$7.20 + N$13.70/N$500 max N$35 |

## Management fee ops board

| Item | Fee |
|---|---|
| Traderoot monthly | N$26.00 |
| Unmigrated SAP monthly | N$37.45 |
| Service fee monthly | N$3.50 |
| Statement other than normal | N$1 per page |
| Investment statement other than normal | N$1 per page |
| Call Account first N$2,000 deposit/month | No charge |
| Beneficiary digital registration | Free |
| Beneficiary digital monthly | Free / N$10.17 |
| Wage processing | N$25.52 |
| Pensioners wage fee | N$17.50 |
| Internal account payment | N$15.28 |
| 3rd party branch payment | N$27.70 |
| Stop order | N$13.25 |
| Debit order | N$27.71 |
| Internal debit order | N$13.86 |

## Example questions (more)

- Traderoot monthly fee?
- Service fee monthly?
- Wage processing fee?
- Transfer transactional to savings fee?
- Business cash deposit max?
- Premature investment penalty?
- SWIFT min/max?
- Estate closure fee?

## Customer Billing — confirmation and enquiry

| Item | Fee |
|---|---|
| Branch balance enquiry | N$1.61 |
| Branch mini statement | N$1.61 |
| Other-bank ATM balance | N$1.60 |
| Confirmation letter individual | N$5.35 |
| Confirmation letter business | N$10.70 |
| Statement other than normal | N$1 per page |
| Investment statement other than normal | N$1 per page |

Sandbox does not print live NamPost statements — quote fees only.

## Call Account and investment ops

| Item | Fee |
|---|---|
| First N$2,000 cash deposit per month | No charge |
| Cash deposit above N$2,000 | N$1.78/100 max N$3,450 |
| Premature withdrawal penalty | 1.15% on withdrawal amount |
| Investment statement other than normal | N$1 per page |

FTD / SAYE rate tables live in Products — do not invent rates here. Money orders and postal orders are not seeded balance products.

## Wage and management fee ops

| Item | Fee |
|---|---|
| Wage processing (salary and others) | N$25.52 |
| Wage processing pensioners | N$17.50 |
| Traderoot monthly | N$26.00 |
| Unmigrated SAP monthly management | N$37.45 |
| Service fee monthly | N$3.50 |
| Stop orders | N$13.25 |
| Debit orders | N$27.71 |
| Internal debit order | N$13.86 |
| Lost/damaged card admin | N$155.00 |
| Estate account closure | N$140.00 |

## Cash withdrawal ops formula

Cash withdrawal in branch: 2.45% of amount with minimum N$21.36 and maximum N$400. Do not invent ATM own-network withdrawal fees beyond the other-bank ATM formula already published.

## Clearing reminder

On-us `/bank/NAMP/payments` (or pack institution_code); EnCR/EnDo `/pis`→`/namclear`→`/niss`; INSTANT `/pis`→`/ips`→`/niss`; CoF `/cof`; CoP `/cop`. Synthetic only — not live Namclear, IPS, or NamPost core.

Individual cash deposit N$1–N$1,000 is N$0.80 per N$100. Above N$1,000 is N$1.58 per N$100 max N$3,450. Business cash deposit is N$2.14 per N$100 max N$5,750.

## Social Cash Grant ops (published schedule — Documented-gap runtime)

MoF collaboration programme. Published payment-window framing: first three days pensioners; next three days child and disability; last two days basic income grants. Missed slots may withdraw later at any of 147 points of presence after the normal programme. Beneficiaries within 5 km of a post office withdraw there in full or in part; those further away use a mobile team. The published FAQ states no cost to beneficiaries, with up to 3 partial withdrawals covered by the Ministry, and re-registration for cash grant recipients only at a point of presence or a mobile team with ID or passport and the grant card (pensions paid to commercial banks or SmartCards need no re-registration). Bedridden recipients are supported through the local councillor's office. Radio / SMS / community notices keep beneficiaries informed. Sandbox seeds a G2P account category only — not MoF grant logistics, mobile teams, or live PoP cash payout.

## Third-party bill collection (Documented-gap)

Published one-stop bill/account payments and MTC / TN Mobile airtime at Post Offices. Not a seeded `/pis` rail. Money orders / postal orders remain Documented-gap instruments.

