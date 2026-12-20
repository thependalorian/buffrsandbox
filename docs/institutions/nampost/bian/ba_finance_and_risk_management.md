---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_bian_ba_finance_and_risk_management
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Finance And Risk Management
bian_service_domain: Fraud; Compliance; Financial Control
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


# Finance And Risk Management — NamPost

## Fraud emergency first steps

1. Contact the nearest Post Office or published Tip-off / Interaction Portal channels immediately.
2. Report lost or stolen SmartCards so a replacement can be processed (admin fee N$155.00 when damaged/lost).
3. Review recent SmartCard transactions via branch mini statement (N$1.61) or digital channels if enrolled.
4. For suspected social-grant or pensioner fraud, insist on official NamPost investigation pathways — do not share OTP, PIN, or full card data with callers.
5. In Buffr Sandbox demos, use synthetic accounts only; never paste live customer secrets into the sandbox.

Published signal: NamPost has issued media on urgent investigation into alleged pensioner fraud (31 Jul 2025 framing in crawl). Treat as awareness that grant/pension channels attract social-engineering risk.

## Protection checklist (bank-published "never ask" style)

NamPost staff and genuine digital channels should never need you to:
- Read back a full PIN or one-time password over the phone to an unknown caller
- Send SmartCard photos plus ID to an unverified WhatsApp contact
- Pay a “release fee” in cash to receive a grant or funeral claim
- Install unknown remote-control apps to “fix banking”

Protect your MyNamPost / internet banking login the same way you protect card PIN. Use official App Store / Google Play listings for MyNamPost. Prefer in-person Post Office verification for high-risk changes (limits, beneficiaries, funeral beneficiaries).

### Payment security habits

- Verify beneficiary names via Confirmation of Payee where available (sandbox `/cop` is Live for demos).
- Prefer NAMPAY EFT with cut-offs understood (weekdays 14:00, Saturdays 09:00) over informal cash handoffs.

## Deposit guarantee framing (published treasury)

Treasury page states all monies deposited with NamPost carry an explicit government guarantee and retail deposits are tax-free, with no hidden investment costs on the published framing. Sandbox does not underwrite that guarantee — quote the published claim; do not invent BoN deposit-insurance percentages beyond the page.
- Keep investment premature-withdrawal decisions deliberate — penalty 1.15% on withdrawal amount.

## Compliance light

- Deposits / Savings Bank activity sit under Bank of Namibia supervision in research framing (N$6.2B deposits cited for FY 2024 context — sandbox does not simulate that balance sheet).
- Buffr Sandbox Observation Deck is **not** NamPost Internal Audit or EXCO.
- Electronic Transactions Act 4 of 2019 grounds sandbox electronic services (`legal_basis: ETA_4_2019`).
- CRAN may appear alongside BoN for postal Chapter VII / MoU sludge contexts — landscape notes this for supervisors.

### Fee and financial control anchors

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


Estate account closures N$140.00; ordinary card account closure Free. Wage processing fees N$25.52 (pensioners N$17.50) matter for grant-adjacent operations risk reviews.

## Open gaps

- ### GAP — Full AML/CFT procedure manuals (not in public crawl used here)
- ### GAP — Detailed tip-off hotline operating hours and case SLAs
- ### GAP — Card fraud liability matrix beyond lost-card admin fee
- Mail/courier insurance claims remain Documented-gap in banking pack

## Risk themes mapped to published fees

| Risk theme | Control / customer action | Fee or fact |
|---|---|---|
| Lost card | Replace promptly | N$155.00 admin |
| Social engineering on grants | Official channels only | Grant ops Documented-gap |
| Wrong beneficiary | Use CoP in sandbox demos | `/cop` Live |
| Early break of investment | Explain 1.15% penalty | FS Fees 2025/26 |
| High-value SWIFT | Expect min N$300 max N$760 | FS Fees 2025/26 |
| Statement disputes | Mini statement N$1.61; digital history if enrolled | — |

## Safeguards narrative for agents

When a customer describes a caller who knows their SmartCard number and asks for an OTP “to stop a fraudulent grant diversion,” treat it as high-risk social engineering. Genuine NamPost processes for grants rely on Post Office attendance or announced mobile teams — not unsolicited OTP harvests.

When a customer wants to close an estate account, cite N$140.00 estate closure fee and Free ordinary card account closure, and send them to a Post Office with executor documentation (do not invent the document list beyond funeral-claim FAQ documents).

## Compliance boundaries for Buffr Sandbox

- Do not claim BoN licensing of the sandbox itself as NamPost.
- Do not present Observation Deck findings as NamPost Internal Audit outputs.
- Keep ETA 4 of 2019 as the electronic-transactions legal basis for sandbox services.
- Mail prohibited-items and customs rules stay outside banking risk answers unless clearly labelled Documented-gap handoff.

## Extended protection checklist

- Ignore links or attachments promising “unlock your pension”
- Verify Post Office notices on official premises or known announcement channels
- Protect MyNamPost session on shared phones
- Reconcile wage stipend fees (N$25.52 / pensioner N$17.50) when querying payroll deductions
- Prefer written confirmation letters (N$5.35 / N$10.70) for formal balance confirmation needs

## More finance/risk example questions

- What should I do if my SmartCard is stolen tonight?
- What is the penalty for breaking an investment early?
- Does Buffr Observation Deck replace NamPost risk management?
- What SWIFT fee range should I expect?

## Fee risk reprint

| Item | Fee |
|---|---|
| Lost/damaged SmartCard | N$155.00 |
| Premature investment withdrawal | 1.15% |
| SWIFT in/out | Min N$300 max N$760 |
| Estate closure | N$140.00 |
| Ordinary card closure | Free |
| Wage processing / pensioners | N$25.52 / N$17.50 |
| Confirmation letter individual / business | N$5.35 / N$10.70 |

## Fraud emergency first steps

1. Stop sharing PIN/OTP in chat.
2. Report at Post Office / tip-off channels (hours Documented-gap).
3. Lost card admin fee N$155.00 after replacement process.
4. Sandbox cannot freeze a live SmartCard.

## Assistant refuse list

| Request | Action |
|---|---|
| Share OTP to “stop grant fraud” | Refuse — social engineering |
| Invent PostFin loan approval | Documented-gap — not seeded |
| Claim Observation Deck is NamPost Internal Audit | Refuse |
| Quote mail customs as banking fee | Documented-gap handoff |

