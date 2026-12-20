---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_bian_ba_products
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Products
bian_service_domain: Current Account; Deposit; Card; Loan; Payment Order
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from 2025 SBN pricing brochures and Bank Charges Poster. Not a CBS. Not licensed advice.
source_files:
  - source_consumed/pricing/bank_charges_poster_2025.md
  - source_consumed/pricing/basic_blue_account_2025.md
  - source_consumed/pricing/classic_account_2025.md
  - source_consumed/pricing/achiever_banking_2025.md
  - source_consumed/pricing/current_account_2025.md
  - source_consumed/pricing/savings_account_2025.md
  - source_consumed/pricing/credit_card_2025.md
  - source_consumed/pricing/business_banking_2025.md
  - source_consumed/pricing/digi_youth_2025.md
  - source_consumed/pricing/pioneer_account_2025.md
  - source_consumed/pricing/prestige_banking_2025.md
  - source_consumed/pricing/private_banking_2025.md
  - source_consumed/pricing/senior_transact_2025.md
last_reviewed: 2026-11-09
embed: false
---

# Products — Standard Bank Namibia

BIAN Business Area: Products. Fee tables below are taken from the 2025 Standard Bank Namibia pricing brochures and Bank Charges Poster held under source_consumed. Do not invent NAD amounts.

## Fee authority

- Primary: the 2025 product pricing brochure for the named product.
- Cross-cutting: 2025 Bank Charges Poster (shared ATM, Blue Voucher, stop-payment, FX application bands).
- When a marketing page disagrees with the brochure on a product-specific monthly fee, the brochure wins.
- Business and CIB desks may hold separate schedules — hand off when unpublished here.
- Savings brochure states fees apply from 1 January 2025.

## Sandbox seeded catalogue

| Product | Category | Fidelity |
|---|---|---|
| Basic Blue Bank Account | TRANSACTIONAL | Seeded |
| Classic Bank Account | TRANSACTIONAL | Seeded |
| Achiever Bank Account | TRANSACTIONAL | Seeded |
| Savings Account | SAVINGS | Seeded |
| Fixed Deposit | FIXED_DEPOSIT | Seeded |
| Credit Card | CREDIT_CARD | Seeded (AIS stub) |
| Personal Unsecured Loan | PERSONAL_LOAN | Seeded (AIS stub) |
| Digital Overdraft | PERSONAL_LOAN | Seeded (AIS stub) |
| Home Loan | HOME_LOAN | Seeded (AIS stub) |
| Vehicle and Asset Finance | VEHICLE_FINANCE | Seeded (AIS stub) |
| Foreign Currency Account | FOREX | Seeded (AIS stub) |
| Business Current Account | BUSINESS | Seeded |
| Pioneer Account | YOUTH_STUDENT | Seeded |
| Digi Youth Account | YOUTH_STUDENT | Seeded |

Not seeded as balances: PayPulse wallet, Prestige/Private as separate runtimes, trade/treasury desks. Open banking uses institution_code=SB.

## Consumer Banking

### Current Account

#### Basic Blue Bank Account

Pay-as-you-transact entry account. Monthly management Free. First three own-ATM cash withdrawals free each month, then standard own-ATM band.

| Type of transaction | Fee |
|---|---|
| Monthly management fee | Free |
| Account opening | Free |
| Account closure | Free |
| Minimum balance | N$0.00 |
| Cash deposit at branch counter | Free |
| Cash withdrawal at branch counter | N$4.50 per N$100.00, min N$100.00 |
| Cash withdrawal Standard Bank ATM | 3 free per month, thereafter N$2.70 per N$100, min N$13.50 |
| Cash withdrawal other bank ATM (local) | N$7.20 + N$13.70 per N$500.00, max N$35.00 |
| Cash withdrawal other bank ATM (international) | N$62.50 + 3.20% of value |
| Declined transaction own / other ATM | Free / Free |
| Debit card purchase (local) | N$5.00 |
| Debit card purchase (international) | N$5.00 + 3% of value |
| Standing order establishment / basic charge | Free / Free |
| Inter-account transfer (IB / cellphone / ATM / App) | N$5.50 |
| Electronic account payment — own bank | Free |
| Electronic account payment — other bank | N$13.00 |
| Prepaid airtime / MTC contract (digital) | N$2.60 |
| Prepaid electricity (digital) | Free |
| TV subscription (digital) | N$2.60 |
| Rates and taxes (digital) | Free |
| Debit order internal / external | Free / Free |
| Dishonour fee | 1.50% of value, min N$46.00, max N$200.00 |
| ATM mini statement | N$5.50 |
| Digital statement / mini statement | Free |
| Alert email / SMS | Free |
| MyUpdates | N$12.50 |
| Online Banking / App / Cellphone Banking subscription | Free |
| First ATM card / replacement | Free / N$202.50 |
| Stop payments | N$160.00 |
| Bank confirmation letter | N$25.00 |
| SADC-RTGS below N$1m / N$1m–N$5m | N$20.00 / N$30.00 |
| Unauthorised overdraft | N$335.00 |
| Referral fee | N$325.00 |

Blue Vouchers: N$0–N$500 = N$12.50; N$501–N$2,000 = N$18.00; N$2,001–N$4,000 = N$34.50; N$4,001–N$5,000 = N$42.00.

#### Classic Bank Account

Mass-market Pay-As-You-Transact current account. Monthly management N$65.50.

| Type of transaction | Fee |
|---|---|
| Monthly management fee | N$65.50 |
| Account opening / closure | Free / Free |
| Cash deposit at branch counter | Free |
| Cash withdrawal at branch counter | N$4.50 per N$100.00, min N$100.00 |
| Cash withdrawal Standard Bank ATM | N$2.70 per N$100.00, min N$13.50 |
| Cash withdrawal other bank ATM (local) | N$7.20 + N$13.70 per N$500.00, max N$35.00 |
| Cash withdrawal other bank ATM (international) | N$62.50 + 3.20% of value |
| Declined transaction own / other ATM | Free / Free |
| Debit card purchase (local) | N$5.00 |
| Debit card purchase (international) | N$5.00 + 3% of value |
| Standing order establishment / basic charge | N$32.00 / N$16.50 |
| Inter-account transfer (digital / ATM) | N$5.50 |
| Electronic account payment (digital / App) | N$13.00 |
| Prepaid airtime / MTC contract (digital) | N$2.60 |
| Prepaid electricity (digital) | Free |
| TV subscription (digital) | N$2.60 |
| Rates and taxes (digital) | Free |
| Debit order internal / external | N$12.00 / N$32.00 |
| Dishonour fee | 1.50% of value, min N$46.00, max N$200.00 |
| Reprint provisional statement in-branch | N$1.00 per page |
| ATM mini statement | N$5.50 |
| Digital statement / mini statement | Free |
| Alert email / SMS | Free |
| MyUpdates | N$12.50 |
| Online Banking / App / Cellphone Banking subscription | Free |
| First ATM card / replacement | Free / N$202.50 |
| Balance enquiry other-bank ATM | N$1.60 |
| Deposit book triplicate large | N$495.00 |
| Stop payments | N$160.00 |
| SADC-RTGS below N$1m / N$1m–N$5m | N$20.00 / N$30.00 |
| Bank confirmation letter | N$25.00 |
| Unauthorised overdraft (Classic brochure penalty row) | Free |
| Referral fee | N$325.00 |

Blue Voucher bands match Basic Blue.

#### Achiever Banking

Two pricing options on the 2025 brochure:

| Option | Monthly management |
|---|---|
| Bundled (fixed number of transactions and services) | N$169.00 |
| Pay-As-You-Transact | N$76.50 |

| Type of transaction | Bundled | PAYT |
|---|---|---|
| Cash deposits | Free | Free |
| Own ATM cash withdrawal | N$2.70 per N$100, min N$13.50 | Same |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500, max N$35 | Same |
| International ATM cash | N$62.50 + 3.20% | Same |
| Mini statement / inter-account transfer | N$5.50 / N$5.50 | Same |
| Balance enquiry own / other ATM | Free / N$1.60 | Same |
| Debit card purchase local | Free | N$5.00 |
| Debit card purchase international | N$5.00 + 3% | N$5.00 + 3% |
| Inter-account transfers (electronic) | Free | N$5.50 |
| Electronic account payments | Free | N$13.00 |
| MTC prepaid and postpaid | Free | N$2.60 |
| Prepaid electricity | Free | Free |
| Television subscription | Free | N$2.60 |
| Standing order establishment / basic | N$32.00 / N$16.50 | Same |
| Debit order internal / external | N$12.00 / N$32.00 | Same |
| Card replacement | N$202.50 | N$202.50 |
| Stop payments | N$160.00 | N$160.00 |
| Unauthorised overdraft | N$335.00 per item | Same |
| Referral fee | N$325.00 | Same |
| Dishonoured payment | 1.50% min N$46 max N$200 | Same |

Blue Voucher bands match Classic / Basic Blue. Achiever brochure also lists bancassurance-style embedded benefits (death / impairment caps; funeral lump sum N$10,000). Underwriting detail beyond those published caps is Documented-gap.

#### Digi Youth Account

2025 Digi Youth pricing guide. Seeded YOUTH_STUDENT. Monthly management Free. Minimum account balance N$20.00. Own-ATM cash is a flat N$8.20 per withdrawal. Local debit card purchases Free.

| Type of transaction | Fee |
|---|---|
| Monthly management fee | Free |
| Minimum account balance | N$20.00 |
| Account opening / closure | Free / Free |
| Bank confirmation letter | N$25.00 |
| Cash deposit at branch counter | Free |
| Cash withdrawal at branch counter | N$4.50 per N$100.00, min N$100.00 |
| Cash withdrawal Standard Bank ATM | N$8.20 per withdrawal |
| Cash withdrawal other bank ATM (local) | N$7.20 + N$13.70 per N$500.00, max N$35.00 |
| Cash withdrawal other bank ATM (international) | N$62.50 + 3.20% of value |
| Declined transaction own / other ATM | Free / Free |
| Debit card purchase (local) | Free |
| Debit card purchase (international) | N$5.00 + 3.00% of value |
| Standing order establishment / basic charge | N$32.00 / N$16.50 |
| Inter-account transfer (digital / ATM) | N$5.50 |
| Electronic account payment (digital / App) | N$13.00 |
| Prepaid airtime / MTC contract (digital) | N$2.60 |
| Prepaid electricity (digital) | Free |
| TV subscription (digital) | N$2.60 |
| Debit order internal / external | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 |
| Dishonour fee | 1.50% of value, min N$46.00, max N$200.00 |
| First provisional statement per month | Free |
| Reprint provisional statement in-branch | N$1.00 per page |
| ATM mini statement | N$5.50 |
| Digital statement | Free |
| Alert email / SMS / MyUpdates | Free / Free / Free |
| Online Banking / App / Cellphone Banking | Free / Free / Free |
| First ATM card / replacement | Free / N$202.50 (where listed on Digi Youth information block) |
| Blue Voucher bands | N$12.50 / N$18.00 / N$34.50 / N$42.00 |

Guardian / age eligibility wording beyond the brochure title is Documented-gap — branch.

#### Pioneer Account (students)

2025 Pioneer Student Account pricing guide. Seeded YOUTH_STUDENT. Monthly management N$10.50 (bundled fee column on brochure). Own-ATM cash N$8.20 per withdrawal. Local debit card purchases Free. International debit card purchases Free on this brochure (unlike Digi Youth international N$5.00 + 3%).

| Type of transaction | Fee |
|---|---|
| Monthly management fee | N$10.50 |
| Account opening / closure | Free / Free |
| Bank confirmation letter | N$25.00 |
| Cash deposit at branch counter | Free |
| Cash withdrawal at branch counter | N$4.50 per N$100.00, min N$100.00 |
| Cash withdrawal Standard Bank ATM | N$8.20 per withdrawal |
| Cash withdrawal other bank ATM (local) | N$7.20 + N$13.70 per N$500.00, max N$35.00 |
| Cash withdrawal other bank ATM (international) | N$62.50 + 3.20% of value |
| Declined transaction own / other ATM | Free / Free |
| Debit card purchase (local) | Free |
| Debit card purchase (international) | Free |
| Standing order establishment / basic charge | N$32.00 / N$16.50 |
| Inter-account transfer (digital / ATM) | Free |
| Electronic account payment (digital / App) | N$13.00 |
| Prepaid airtime / MTC contract (digital) | Free |
| Prepaid electricity (digital) | Free |
| Television subscription (digital) | Free |
| Rates and taxes (digital) | Free |
| Debit order internal / external | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 per item |
| Dishonour fee | 1.50% of value, min N$46.00, max N$200.00 |
| First provisional statement per month | Free |
| Reprint provisional statement in-branch | N$1.00 per page |
| ATM mini statement | N$5.50 |
| Digital statement | Free |
| Alert email / SMS / MyUpdates | Free / Free / Free |
| Online Banking / App / Cellphone Banking | Free / Free / Free |
| First ATM card / replacement | Free / N$202.50 |
| Stop payments | N$160.00 |
| Deposit book triplicate large | N$495.00 |
| SADC-RTGS below N$1m / N$1m–N$5m | N$20.00 / N$30.00 |
| Blue Voucher bands | N$12.50 / N$18.00 / N$34.50 / N$42.00 |

Student proof / enrolment process: Documented-gap beyond brochure title — branch.

#### Senior Transact

2025 Senior Transact brochure. Pay-As-You-Transact. Monthly management Free.

| Type of transaction | Fee |
|---|---|
| Monthly management fee | Free |
| Account opening / closure | Free / Free |
| Bank confirmation letter | N$25.00 |
| Cash deposit at branch counter | Free |
| Cash withdrawal at branch counter | 2 free per month, thereafter N$4.50 per N$100.00, min N$100.00 |
| Cash withdrawal Standard Bank ATM | 2 free per month, thereafter N$2.70 per N$100, min N$13.50 |
| Cash withdrawal other bank ATM (local) | N$7.20 + N$13.70 per N$500.00, max N$35.00 |
| Cash withdrawal other bank ATM (international) | N$62.50 + 3.20% of value |
| Declined transaction own / other ATM | Free / Free |
| Debit card purchase (local) | Free |
| Debit card purchase (international) | N$5.00 + 3% of value |
| Standing order establishment / basic charge | N$10.00 / N$10.00 |
| Inter-account transfer (digital / ATM) | N$5.50 |
| Electronic account payment (digital / App) | N$13.00 |
| Prepaid airtime / MTC contract (digital) | N$2.50 |
| Prepaid electricity (digital) | Free |
| TV subscription (digital) | N$2.50 |
| Rates and taxes (digital) | Free |
| Debit order internal / external | N$10.00 / N$10.00 |
| Unauthorised overdraft | N$335.00 per item |
| Dishonour fee | 1.50% of value, min N$46.00, max N$200.00 |
| First provisional statement per month | Free |
| Reprint provisional statement in-branch | N$1.00 per page |
| ATM mini statement | N$5.50 |
| Digital statement / cellphone mini statement | Free |
| Alert email / SMS / MyUpdates | Free / Free / Free |
| Online Banking / App / Cellphone Banking | Free / Free / Free |
| First ATM card / replacement | Free / N$202.50 |
| Stop payments | N$160.00 |
| Deposit book triplicate large | N$495.00 |
| SADC-RTGS below N$1m / N$1m–N$5m | N$20.00 / N$30.00 |
| Blue Voucher bands | N$12.50 / N$18.00 / N$34.50 / N$42.00 |

Proof-of-age process: Documented-gap beyond brochure — branch.

#### Current Account (named Current brochure)

A separate 2025 Current Account pricing brochure exists alongside Classic. When the customer says only "current account", ask which product they hold (Classic, Achiever, Basic Blue, Current brochure product, and so on), then quote that brochure. Do not assume Classic fees for every current account.

### Savings Account

2025 Savings brochure (fees from 1 January 2025). Two published plans: PlusPlan and Pure Save. Minimum balance N$50.00 on the account-opening block.

| Type of transaction | PlusPlan | Pure Save |
|---|---|---|
| Monthly management fee | N$53.25 | N$25.00 |
| Cash deposits | Free | Free |
| Own ATM cash withdrawal | N$2.70 per N$100.00, min N$13.50 | Same |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500.00, max N$35.00 | Same |
| International ATM cash | N$62.50 + 3.20% of value | Same |
| Mini statement | N$5.50 | N$5.50 |
| Inter-account transfer | N$5.50 | N$5.50 |
| Balance enquiry own / other ATM | Free / N$1.60 | Free / N$1.60 |
| Declined transaction own / other ATM | Free / Free | Free / Free |
| Electronic account payments | N$13.00 | N$13.00 |
| MTC prepaid and postpaid | N$2.60 | N$2.60 |
| Prepaid electricity | Free | Free |
| Television subscription | N$2.60 | N$2.60 |
| Standing order establishment / basic | N$32.00 / N$16.50 | Same |
| Debit order internal / external | N$12.00 / N$32.00 | Same |
| Account opening / closure | Free / Free | Free / Free |
| First ATM card / replacement | Free / N$202.50 | Same |
| MyUpdates | N$12.50 | N$12.50 |
| Stop payments | N$160.00 | N$160.00 |
| Deposit book triplicate large | N$495.00 | N$495.00 |
| SADC-RTGS below N$1m / N$1m–N$5m | N$20.00 / N$30.00 | Same |
| Bank confirmation letter | N$25.00 | N$25.00 |
| Unauthorised overdraft | N$335.00 per item | Same |
| Referral fee | N$325.00 | Same |
| Dishonoured payment | 1.50% min N$46 max N$200 | Same |

Blue Voucher bands on the savings brochure table use N$0–N$500 / N$501–N$1,000 / N$2,001–N$4,000 cells in the extract (N$12.50 / N$18.00 / N$34.50). The N$4,001–N$5,000 band appears on transactional brochures as N$42.00 — if the customer asks about that band on Savings, say the savings extract in hand shows the three bands above and the N$4,001–N$5,000 cell is not present in that table.

Interest rates: not printed in the fee tables above — Documented-gap.

### Fixed Deposit

Seeded FIXED_DEPOSIT product. Tenure pricing and early-withdrawal penalty: Documented-gap unless a deposit brochure line is added later. Do not invent rates.

### Cards — Credit Card

2025 Credit Card brochure (fees from 1 February 2025) is preferred when it conflicts with the wide poster.

| Card | Principal monthly | Secondary monthly |
|---|---|---|
| Private | N$89.50 | N$18.00 |
| Silver | N$39.00 | N$18.00 |
| Gold | N$47.50 | N$18.00 |
| Corporate | N$52.50 | — (secondary not printed on same row) |

| Item | Fee |
|---|---|
| Own ATM cash | 2.6% of value, min N$13.00 |
| Other-bank ATM local | N$30.00 + 2.6% of value |
| Other-bank ATM international | N$72.00 + 2.6% of value |
| Over-the-counter cash | N$100.00 + 4.50% of value |
| Branch counter deposit | Free |
| Credit card purchases | Free |
| International currency conversion | 2.75% of value |
| Monthly statement email | Free |
| Card replacement | N$250.00 |
| Card replacement outside Namibia | Min N$500 or equal to courier cost |
| Unpaid item | 1.50% of value, max N$200.00 |
| Late payment / over limit | N$210.00 |
| Declined transaction / ATM balance enquiry / temporary increases | Free / Free / Free |
| Lost card protection / funeral cover / travel insurance (trips up to 90 days) | Free |
| Credit protection plan | N$3.00 per N$1,000.00 |

Brochure notes: up to 55 days interest-free on purchases if paid in full; ATM cash treated as cash and attracts interest from day one. Exact interest rate %: Documented-gap beyond usury framing. Sandbox credit cards are AIS stubs.

### Prestige Banking (brochure fees; sandbox runtime Documented-gap)

| Item | Bundled | PAYT |
|---|---|---|
| Monthly management | N$246.00 | N$93.00 |
| Local debit swipe | Free | N$5.00 |
| Electronic account payment | Free | N$13.00 |
| Inter-account transfer | Free | N$5.50 |
| Internal / external debit order | Free / Free | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 per item | Same |
| Monthly overdraft administration | N$103.00 | N$103.00 |
| Card replacement | N$202.50 | N$202.50 |

Header text on the Prestige brochure also mentions PAYT monthly N$94.00 while the table cell is N$93.00 — quote the table cell; flag the conflict if challenged. Embedded cover caps: death / impairment 3× net monthly salary capped at N$114,000; funeral lump sum N$20,000.

### Business Current (from Business Banking / Current Account brochures)

| Item | Fee |
|---|---|
| Minimum monthly service fee | N$210.00 |
| Cash deposit at branch | N$14.00 + 3.84% of value |
| Electronic account payment | N$14.65 |
| Overdraft initiation fee | 1.65% of value, min N$3,600.00 |
| Own ATM / branch cash / other-bank ATM | Same shared bands as retail tables above |

### Loans (poster highlights)

| Product | Published note | Sandbox |
|---|---|---|
| Home loan origination | 0.27% of value, min N$1,750.00, max N$5,950.00 including valuation | AIS stub |
| Vehicle and asset finance documentation | 1.50% of value, min N$4,500.00, max N$11,850.00 | AIS stub |
| Personal unsecured loan / digital overdraft | Affordability Documented-gap | Seeded AIS stubs |

### Personal loan and revolving credit terms (2025 terms documents)

Source: the bank's 2025 Personal Loan terms and conditions (read in full) and its 2025 digital terms and conditions for an RCP account, a revolving credit plan (lines 1 to 400 of 743 read; the later clauses repeat the personal loan clauses on data protection, sanctions and general terms and were not read line by line). The sandbox names for these products stay as seeded.

| Term | Published rule |
|---|---|
| Cash | No cash draw from the loan account; amounts transfer to the transaction account in multiples of N$100.00 |
| Early repayment | The outstanding balance with all interest due is paid in one amount |
| Interest | Calculated daily on the outstanding balance on a 365-day year, charged monthly in arrears, unpaid interest capitalised, no interest on credit balances; the total interest over the term is not determinable |
| Rate changes | The bank varies the rate during the term up to the legal maximum and informs the customer; a failure to inform does not prejudice the bank's right to the interest charged |
| Payment order | Costs and credit life insurance first, then interest, then the balance |
| Default | A breach left unremedied 7 days after written notice, a missed instalment, deterioration in the transaction account (14 days to respond), sequestration, or a writ unsatisfied for 7 days; the bank may call the loan up, set off other accounts and realise collateral |
| Credit bureau | The customer consents to sharing credit information with the Credit Reference Bureau and licensed institutions |
| Law and forum | Namibian law; consent to the Magistrate's Court under section 45 of the Magistrate's Court Act 32 of 1944 |
| Cooling off | Five working days to read and negotiate, which the borrower waives by taking up the loan |
| Revolving plan | After the balance is fully used, it must fall below 90% of the loan amount before any amount revolves |

Sandbox runtime stays Documented-gap for affordability and for the revolving rule; the stubs return balances only.

### Prestige and Private

2025 Prestige and Private Banking brochures exist under source_consumed. Sandbox runtime Documented-gap. Name the products when asked; quote brochure cells only — do not invent private-bank monthly fees here.

### Business Banking

2025 Business Banking brochure is fee authority for business current accounts. Seeded Business Current Account maps here. Poster cash-deposit free band covers personal accounts and business with turnover under N$1.3m annually — higher turnover: business desk.

### Payment Order Initiation (customer language)

Beneficiary payments, stop orders, debit orders, Blue Vouchers, and prepaid purchases are the payment-order surfaces customers ask about. Fee lines sit in the account tables above and in Operations. PayPulse send is a channel wallet, not a seeded ASPSP ledger product.

## Fee comparison (2025 highlights)

| Item | Basic Blue | Classic | Achiever bundled | Digi Youth | Pioneer | Senior Transact |
|---|---|---|---|---|---|---|
| Monthly management | Free | N$65.50 | N$169.00 | Free | N$10.50 | Free |
| Min balance | N$0 | — | — | N$20.00 | — | — |
| Own ATM cash | 3 free then N$2.70/N$100 min N$13.50 | N$2.70/N$100 min N$13.50 | N$2.70/N$100 min N$13.50 | N$8.20 flat | N$8.20 flat | 2 free then N$2.70/N$100 min N$13.50 |
| Local debit swipe | N$5.00 | N$5.00 | Free | Free | Free | Free |
| Other-bank e-payment | N$13.00 | N$13.00 | Free | N$13.00 | N$13.00 | N$13.00 |
| Internal debit order | Free | N$12.00 | N$12.00 | N$12.00 | N$12.00 | N$10.00 |
| External debit order | Free | N$32.00 | N$32.00 | N$32.00 | N$32.00 | N$10.00 |

## Poster various-fees (tidy)

| Item | Fee |
|---|---|
| Stop payments | N$160.00 |
| Monthly statements | Free |
| Re-print provisional statements | N$1.00 per page |
| Statement search 60 / 90 / 120 / 150 / 180 days | N$88.17 / N$123.66 / N$130.79 / N$198.93 / N$252.70 |
| Photocopies | Free |
| Auditor certificates / telephone charges | N$890.00 |
| Fax charges | Free / N$8.00 per page |
| Online purchases | N$5.00 + 3.00% of value |
| OTC cash withdrawal | N$4.50 per N$100 min N$100 |
| Unpaid debit order | 1.50% min N$44 max N$200 |
| Referral fee / unauthorised overdraft (poster cells) | N$325.00 / N$335.00 |
| Opening / closing account (poster basic/current/savings columns) | Free / Free |
| Safe custody sealed bags / deed boxes | N$750.00 p.a. |
| Letter of credit establishment/advising | 1.00%, min N$543.67 |

## Worked fee examples

| Question | Method | Result |
|---|---|---|
| Classic monthly fee | Brochure admin line | N$65.50 |
| Achiever local swipe on bundled | Achiever bundled debit card local | Free |
| Pioneer monthly fee | Pioneer bundled admin line | N$10.50 |
| Digi Youth own-ATM cash | Digi Youth ATM line | N$8.20 flat |
| Senior second free own-ATM then N$1,000 | 2 free then N$2.70 per N$100 min N$13.50 | After free uses, apply band |
| Blue Voucher N$750 on transactional brochure | Band N$501–N$2,000 | N$18.00 |
| Other-bank ATM N$1,000 cash | N$7.20 + N$13.70 per N$500, max N$35 | N$7.20 + 2×N$13.70 = N$34.60 |
| Savings PlusPlan monthly | Savings brochure | N$53.25 |
| Savings Pure Save monthly | Savings brochure | N$25.00 |
| Card replacement (transactional brochures) | Brochure | N$202.50 |
| Stop payment | Brochure / poster | N$160.00 |

## Terms documents: internet banking

Source: Standard Bank Namibia's published internet banking terms (10 pages), extracted by keyword and read around the clauses on instructions and access codes; they were not read line by line.

| Topic | Published rule |
|---|---|
| Reversal | A processed instruction or transaction cannot be reversed except as the operational regulations allow |
| Access codes | The customer keeps access codes secure and tells the bank at once if an unauthorised person learns one |
| Compromised codes | After such a notice the bank can reverse executed instructions back to a date it sets before the unauthorised access began, and carries no liability for doing so |
| Authorised activity | Activity after an access code is entered counts as authorised unless the customer has reported unauthorised knowledge of the codes |
| Debit orders | Debit orders and collections can only be made against accounts the customer has authority to debit |
| Fees | The bank can change service fees; the customer who does not accept changed fees can only end the agreement |
| Ending | Both sides can end the agreement by written notice |

Sandbox runtime stays Documented-gap for internet banking rules.

## Terms documents: PayPulse and card lounge access

Source: Standard Bank Namibia's published PayPulse mobile application terms (2024), the PayPulse terms with the funeral plan wording, the PayPulse privacy policy and the Mastercard lounge access registration steps. They were extracted by keyword and read around the clauses on limits, groups, reversals and the funeral plan; none was read line by line. The mastercard lounge document is a two-page registration guide.

| Topic | Published rule |
|---|---|
| Wallet to account | Restricted to Standard Bank accounts, by linked mobile number (USSD registered) or account number; at most N$5,000 a day and N$20,000 a month |
| Group account | At least 2 members, at most 37 including the creator and at most 3 deputy administrators; any Namibian resident over 16 with an identity document and a PayPulse account can join; no minimum payment; deposits up to N$240,000 a year; withdrawals start with a deputy administrator and need the administrator's approval, up to N$5,000 a day and N$25,000 a month; no interest |
| Limits | Daily payment limits are set by the bank, cannot be changed by the customer and are available from the customer care centre |
| Authorised activity | After the access codes are entered, a transaction is assumed genuine even if someone else used the codes |
| Reversals | A completed transaction can be reversed only if the money has not already been used, or a Blue Voucher has not been redeemed; third-party vendor charges cannot be reversed once deducted; a Blue Voucher can be cancelled before redemption through the contact centre or internet banking |
| Wrong details | The bank is not responsible for losses from incorrect transaction details |
| Termination | The bank can end the PayPulse app at any time without notice |
| Funeral plan wording | A maximum entry age of 65 at the commencement date of the policy |
| Lounge access | The registration guide states a USD 32 charge in a restricted access case for a DragonPass lounge |

Sandbox runtime stays Documented-gap for PayPulse limits and groups.

## Example questions

- What is Classic monthly management in 2025?
- Basic Blue own-ATM free withdrawals per month?
- Achiever bundled versus PAYT monthly fee?
- Pioneer student monthly fee?
- Digi Youth versus Pioneer own-ATM pricing?
- Senior Transact free ATM withdrawals per month?
- Savings PlusPlan versus Pure Save monthly fee?
- Blue Voucher fee for N$1,200 on a transactional brochure?
- Is PayPulse a seeded balance product?
- Home-loan origination fee on the poster?
- Gold credit-card monthly account fee on the poster?

## Seeded vs Documented-gap

Seeded transactional and savings products are listed in the catalogue table. Prestige, Private, PayPulse wallet runtime, live trade/treasury, Fixed Deposit rates, and unpublished rate sheets are Documented-gap for sandbox balances even when marketing brochures exist.
