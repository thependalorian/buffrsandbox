---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_bian_ba_channels
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: Cross Channel; Channel Specific; Servicing; MyNamPost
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


# Channels — NamPost

## Channel handoff summary

| Channel | Fidelity | Note |
|---|---|---|
| Post Office / branch counter | Documented-gap as graph; facts published | 180+ offices / 147 branches in research framing |
| MyNamPost app / Internet Banking | Documented-gap runtime | How-to and EFT facts embedded below |
| NAMPAY EFT (886-000) | Live via sandbox PIS / On-us | Published cut-offs embedded |
| Open Banking AIS/PIS/CoF/CoP | Live | Shared unbundled stack |
| ATM (other banks) | Documented-gap network; fees published | Fee lines in Products / Operations |
| Mobile grant teams | Documented-gap | Social Cash Grant programme facts only |
| Mail / courier counters | Documented-gap | Out of banking ASPSP pack |

## Cross Channel

### Authentication and entitlement

Live MyNamPost / internet banking credentials are not hosted in Buffr Sandbox. Synthetic customers authenticate to sandbox OB and bank APIs only. Published NamPost digital channels require the customer’s SmartCard relationship and app/online enrolment (App Store / Google Play for MyNamPost).

Do not invent OTP lengths, device-binding rules, or biometric policies beyond what published pages state.

### Branch code and receiving payments

- Universal branch / sort code: **886-000**
- SmartCard account numbers start with **911** or **922**
- Other banks selecting Namibia Post Ltd as beneficiary bank can EFT to SmartCard numbers with those prefixes

## Channel Specific

### eBranch / MyNamPost / Internet Banking

Published capabilities for NamPost customers on NAMPAY:
- Transfer to other NamPost clients
- Move funds from account to Savings Pockets
- Send money to commercial banks in Namibia
- Receive payments from other banks directly to SmartCard (911/922)
- Use universal branch code 886-000
- Over-the-counter services at the nearest Post Office

**Payment cut-off times (published)**
- Weekdays: before 14:00
- Saturdays: before 09:00
- Within cut-off: same-day reflection
- After cut-off or Sundays: next business day
- Business clients: Same Day and Dated Services at local Post Office

**How other-bank customers pay a NamPost SmartCard (published)**
1. On your online banking or mobile app, select Namibia Post Ltd as the recipient bank.
2. Enter the SmartCard number (starting with 911 or 922).
3. Enter the amount.
4. Complete the payment with your bank’s standard EFT process.

Sandbox fidelity: MyNamPost is **Documented-gap** as a runtime. EFT orchestration for synthetic accounts uses `/bank/NAMPOST/payments` and `/pis`.

### ATM

NamPost research landscape mentions ATM network as planned/pilot. Published fee schedule prices **withdrawal at other bank's ATM** and **balance enquiry at other bank's ATM** (see fee remount). Do not claim a live NamPost ATM estate in sandbox.

### Branch / Post Office

Research framing: 180+ post offices, 147 branches across 14 regions; ~40% sole financial-services provider in their areas. Branch graph, queues, and teller systems are Documented-gap. Counter fees for cash, enquiries, and third-party payments are embedded in Products fee authority.

### USSD / cellphone banking

No dedicated USSD shortcode how-to was found in the curated banking pages used for this pack. ### GAP — USSD shortcode catalogue after crawl search of banking digital pages.

### Wallet

No separate e-money wallet product is seeded for NamPost. Savings Pockets are referenced in digital EFT copy. Treat standalone wallet ledger as Documented-gap.

## Servicing (contact centre / care handoff)

Published banking details for payments into NamPost Savings Bank investment/smartcard references (third-party bank account used for some collections):
- NamPost Savings Bank
- Standard Bank, Main Branch, Windhoek
- Account no: 241733979
- Branch code: 082372
- Beneficiary statement: use investment / SmartCard account number as reference
- SWIFT: SBNMNANX

Customer care: use Post Office Interaction Portal for complaints/enquiries (published). Tip-off hotline appears in site navigation. Sandbox does not host the portal.

## Fee remount for channel pricing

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


## Example questions

- What is the NamPost branch code for EFT?
- What are MyNamPost / EFT cut-off times on Saturday?
- How do I receive money from another bank onto my SmartCard?
- Is the MyNamPost app Live in Buffr Sandbox?
- How much is an other-bank ATM balance enquiry?
- Where do I open a SmartCard?

## GAP list

- ### GAP — Full post-office locator dataset (town-by-town hours)
- ### GAP — USSD shortcode catalogue
- ### GAP — MyNamPost enrolment MFA step-by-step screenshots
- ### GAP — NamPost-owned ATM estate map

## Regional retail network (research framing — Documented as coverage, not a live graph)

| Region | Example towns | Focus |
|---|---|---|
| Central | Windhoek, Gobabis, Okahandja, Rehoboth | Urban hub |
| South | Keetmanshoop, Mariental, Lüderitz | Southern corridor |
| North East | Tsumeb, Rundu, Katima Mulilo | Kavango / Zambezi |
| North West | Oshakati, Ondangwa, Outapi | Dense north |
| Erongo / coast | Walvis Bay, Swakopmund, Otjiwarongo | Coastal / tourism |

Sandbox does not store branch GPS or opening-hour tables. Direct customers to Post Office Finder on the live NamPost site when they need a physical location; inside sandbox demos, treat branch presence as Documented-gap.

## Channel journey — open SmartCard then bank digitally

1. Visit a Post Office with required identity documents.
2. Open SmartCard Savings (first card issue Free).
3. Optionally open Call / notice / Fixed Term investments (minima N$500 where published).
4. Enrol on MyNamPost or Internet Banking from official stores / published entry.
5. Use EFT before cut-offs for same-day posting.
6. For sandbox demos, skip steps 4–5 and call synthetic AIS/PIS instead.

## Channel journey — receive salary or third-party EFT

Share with payer: bank Namibia Post Ltd, account 911…/922…, branch 886-000. Confirm funds via balance enquiry (branch N$1.61 or digital). Other-bank ATM balance enquiry costs N$1.60 per schedule.

## Channel journey — Social Cash Grant payout

Beneficiary presents at Post Office or waits for mobile team schedule (radio/SMS/community notices). Sandbox only models a G2P_DISBURSEMENT account category — not cash logistics.

## Servicing scripts

**Balance enquiry in branch:** fee N$1.61.
**Mini statement in branch:** fee N$1.61.
**Confirmation letter individual:** N$5.35; business N$10.70.
**Stop order setup:** N$13.25; debit order N$27.71; internal debit order N$13.86.

## Digital vs OTC comparison

| Action | Digital / MyNamPost | OTC Post Office |
|---|---|---|
| NamPost to NamPost transfer | Supported (published) | Supported |
| To other Namibian banks | Supported via NAMPAY EFT | Supported |
| Savings Pocket move | Supported (published) | Ask teller |
| Same-day business dated services | Cut-off rules apply | Explicit Same Day / Dated services |
| Card replacement | Start at branch | Lost/damaged admin N$155.00 |

## More channel example questions

- Which regions does the research landscape list for retail coverage?
- Can I move money to a Savings Pocket on MyNamPost?
- What is the weekday EFT cut-off?
- How much is a business bank confirmation letter?
- Is courier tracking part of the banking channel pack?
- Does sandbox host the MyNamPost binary?

### GAP — Exact App Store / Play Store package IDs
### GAP — Internet banking URL change log
### GAP — Per-branch Saturday teller hours table

## EFT receive onto SmartCard (channel how-to)

1. Payer selects Namibia Post Ltd as recipient bank.
2. Enter SmartCard number starting with 911 or 922.
3. Enter amount and complete the payer bank’s EFT process.
4. Branch code 886-000 where required.

## Cut-off board

| Window | Same-day |
|---|---|
| Weekdays before 14:00 | Yes when within cut-off |
| Saturdays before 09:00 | Yes when within cut-off |
| After cut-off / Sundays | Next business day |

## Channel fee board (2025/26)

| Item | Fee |
|---|---|
| Other-bank ATM withdrawal | N$7.20 + N$13.70 per N$500 max N$35 |
| Other-bank ATM balance enquiry | N$1.60 |
| Branch balance enquiry / mini statement | N$1.61 / N$1.61 |
| POS swipe | N$6.15 |
| CashBack | N$6.00 |
| Digital beneficiary registration | Free |
| Digital beneficiary monthly | Free / N$10.17 |
| Lost/damaged SmartCard | N$155.00 |
| Universal branch code | 886-000 |

## Servicing contacts honesty

Sandbox does not host MyNamPost or live Post Office tickets. Direct customers to the nearest Post Office for card replacement and tip-off fraud reporting. Hours beyond published cut-offs: Documented-gap.

## Channel handoff summary

| Need | Channel |
|---|---|
| Everyday SmartCard banking | Post Office teller / MyNamPost |
| Receive from other banks | EFT to 911/922 via Namibia Post Ltd; branch 886-000 |
| Faster EFT | NAMPAY framing |
| Card replacement | Post Office; admin N$155.00 |
| Open banking demo | Buffr `/ais` `/pis` `/cof` `/cop` · NAMPOST |
| Mail / courier | Documented-gap in banking pack |

## Authentication refuse list

Never collect SmartCard PIN, OTP, or ID images in chat. MyNamPost enrolment MFA screens: Documented-gap beyond official-store download advice.

## More channel worked examples

| Question | Answer |
|---|---|
| Branch code | 886-000 |
| SmartCard prefixes | 911 / 922 |
| Weekday cut-off | Before 14:00 |
| Saturday cut-off | Before 09:00 |
| Other-bank ATM balance | N$1.60 |
| POS swipe | N$6.15 |
| CashBack | N$6.00 |
| Digital beneficiary registration | Free |

## Cross Channel notes

Sandbox open-banking consent is Buffr consent — separate from MyNamPost login. Live MyNamPost is Documented-gap. Prefer CoP before first-time beneficiaries on sandbox demos.

## ATM and branch fee board (channels)

| Item | Fee |
|---|---|
| Other-bank ATM withdrawal | N$7.20 + N$13.70 per N$500 max N$35 |
| Other-bank ATM balance | N$1.60 |
| Branch balance / mini statement | N$1.61 / N$1.61 |
| Branch cash withdrawal | 2.45% min N$21.36 max N$400 |
| Individual cash deposit low / high | N$0.80/N$100 / N$1.58/N$100 max N$3,450 |
| Business cash deposit | N$2.14/N$100 max N$5,750 |
| POS / CashBack | N$6.15 / N$6.00 |
| Lost SmartCard | N$155.00 |

NamPost-owned ATM estate map: Documented-gap. USSD shortcode catalogue beyond EFT instructions: Documented-gap after search of consumed banking digital pages.

## Example questions (more)

- How does another bank pay into my SmartCard?
- What is the Saturday cut-off?
- POS swipe fee?
- Is MyNamPost live here?
- Branch cash withdrawal formula?
- Lost SmartCard fee?
- Other-bank ATM balance enquiry?
- Universal branch code?

## NAMPAY framing

Published digital pages describe NAMPAY as the faster EFT path versus legacy reflection. Exact real-time settlement windows beyond the 14:00 / 09:00 cut-offs remain Documented-gap. Sandbox INSTANT alias is synthetic via `/ips`.

## Digital fee reprint

| Item | Fee |
|---|---|
| Beneficiary digital registration | Free |
| Beneficiary digital monthly | Free / N$10.17 |
| Internal account payment | N$15.28 |
| 3rd party at branches | N$27.70 |
| Transfer savings → transactional | N$4.00 |
| Transfer transactional → savings | No fee |
| SWIFT in/out | Min N$300 max N$760 |

MyNamPost enrolment MFA step-by-step screenshots: Documented-gap. Full post-office locator dataset: Documented-gap.

## Deposit path via published banking details

Published destination for payments into NamPost Savings Bank (use investment / SmartCard account number as reference):

| Field | Published value |
|---|---|
| Bank | Standard Bank, Main Branch, Windhoek |
| Account | 241733979 |
| Branch code | 082372 |
| SWIFT | SBNMNANX |

This is a published remittance path into NamPost Savings Bank — not a sandbox ledger account. Sandbox On-us / PIS stays on `institution_code=NAMPOST` synthetic accounts.

## MyNamPost channel honesty

Published pages name MyNamPost Banking App on App Store and Google Play, plus Online Banking, for NAMPAY EFT. Runtime enrolment, MFA screenshots, and live app session are Documented-gap. Quote capabilities (transfer to NamPost clients, Savings Pockets, commercial banks, receive to 911/922) without inventing OTP lengths.

## Cut-off and EFT-in reprint

Weekdays before 14:00 and Saturdays before 09:00 — payments within these times reflect the same day on published Internet Banking / Mobile App framing. After cut-off or on Sundays: next business day. Business clients use Same Day and Dated Services at local Post Offices (published cue).

Other-bank EFT into SmartCard: select Namibia Post Ltd as recipient bank; enter SmartCard number starting 911 or 922; complete payer bank EFT. Universal branch code 886-000.

## ATM and POS channel board

| Item | Fee |
|---|---|
| Withdrawal at other bank ATM | N$7.20 + N$13.70 per N$500 (max N$35 on the published ATM formula framing) |
| Balance enquiry other bank ATM | N$1.60 |
| POS / swipe sale fee | N$6.15 |
| CashBack | N$6.00 |
| Branch balance enquiry | N$1.61 |
| Branch mini statement | N$1.61 |

MyNamPost is the digital analogue for WhatsApp-style self-service — do not claim a NamPost WhatsApp Banking product.

