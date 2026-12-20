---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: fnb_bian_ba_products
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Products
bian_service_domain: Current Account; Deposit; Card; Loan
institution: FNB Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Self-contained Buffr Sandbox BIAN BA pack. Facts copied from cited crawl/brochure text. Not a CBS. Not licensed advice.
source_files:
  - source_consumed/pricing/retail_pricing_guide_july_2025.md
  - source_consumed/pricing/business_pricing_guide_july_2025.md
  - source_consumed/channels/ewallet.md
last_reviewed: 2026-11-09
embed: false
---


# Products — FNB Namibia

BIAN Business Area: Products. Customers hear product names only.

**Fee rule:** Fee authority is the FNB Namibia Personal Banking Pricing Guide 2025/2026 (effective 1 July 2025) and the Business Pricing Guide July 2025. Amounts below are copied from those guides. Where a comparison-table cell is blank in the extract, mark Documented-gap — do not invent NAD amounts.

Sandbox fidelity labels (Live API / Seeded / Documented-gap) describe Buffr Sandbox runtime, not whether a published fee exists.

## Fee authority

- Personal: Retail Pricing Guide July 2025 (Personal Banking Pricing Guide 2025/2026, effective 1 July 2025).
- Business: Business Pricing Guide July 2025.
- eWallet Send Money bands: Retail guide standard pricing + eWallet product page (same bands).
- Highlights published with the retail guide: free local swipes when not already on Electronic Pricing Option (EPO); reduced Cash@Till and CashPlus withdrawal costs; reduced internal transfers and debit orders; no increase in Send Money (eWallet) fees.

## Sandbox seeded catalogue

| Product | Category | Fidelity |
|---|---|---|
| CardWise Zero Basic Bank Account | TRANSACTIONAL | Seeded |
| Gold Cheque Account | TRANSACTIONAL | Seeded (maps to Gold Lifestyle in pricing guide) |
| Premier Cheque Account | TRANSACTIONAL | Seeded (maps to Platinum Lifestyle in pricing guide) |
| DigiPlus Account | TRANSACTIONAL | Seeded |
| BankWise Account | TRANSACTIONAL | Seeded |
| Savings Account | SAVINGS | Seeded |
| Tax-Free Savings Account | SAVINGS | Seeded |
| Fixed Deposit Account | FIXED_DEPOSIT | Seeded |
| Gold Credit Card | CREDIT_CARD | Seeded (AIS stub) |
| Platinum Credit Card | CREDIT_CARD | Seeded (AIS stub) |
| Personal Loan | PERSONAL_LOAN | Seeded (AIS stub) |
| Home Loan | HOME_LOAN | Seeded (AIS stub) |
| EasyBond | HOME_LOAN | Seeded (AIS stub) |
| Vehicle and Asset Finance | VEHICLE_FINANCE | Seeded (AIS stub) |
| Global Account | FOREX | Seeded (AIS stub) |
| BusinessWise Account | BUSINESS | Seeded |
| Future Account | YOUTH_STUDENT | Seeded |

Documented-gap / not seeded as balance products: eWallet (channel), LifeStart Student (published in retail guide), Senior Lifestyle, Private Clients, Private Wealth, Gold/Platinum/Enterprise business accounts beyond BusinessWise seed name.

Open banking surfaces use `institution_code=FNB` on shared AIS / PIS / CoF / CoP rails.

## Consumer Banking

### Current Account

Transactional accounts may use Pay As You Use (PAYU) or Electronic Pricing Option (EPO). EPO is a fixed monthly fee with unlimited free electronic transactions including debit card purchases, electronic transfers and payments, prepaid purchases, and debit orders (guide wording). Gold, Platinum and Private Clients Lifestyle EPO provide unlimited free electronic transactions including debit card purchases, free emailed statements, scheduled payments, debit orders, Cellphone Banking, FNB App and Online Banking payments as published.

#### CardWise Zero Basic Bank Account

Bank of Namibia Basic Bank Account role for individuals over 18. Suitable for irregular income less than N$2,525 per month or N$30,300 per annum.

Published benefits:

- No monthly account fee
- Free funeral cover of N$2,500
- Free subscription to Online Banking, Cellphone Banking, and the FNB App
- First 3 FNB ATM withdrawals free
- No charges for declined transactions
- Free Cash at Till
- Free local Debit Card Purchases
- Access to insurance products and services

| Item | CardWise Zero |
|---|---|
| Monthly Account Fee | Free |
| Visa Debit Card Purchase (local) | Free |
| Visa International Debit Card Purchases | 3.00% |
| Cash Withdrawal FNB ATM | First 3 ATM withdrawals free |
| Cash Withdrawal Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) |
| Cash Withdrawal FNB Branch | N$109.00 + 4.00% |
| International Branch/ATM Cash Withdrawal | N$68 + 3% |
| Cashback at Point of Sale | Free |
| CashPlus Withdrawals | N$50–N$2,000: N$3.50; N$2,001–N$4,000: N$10.00; greater than N$4,000: N$15.00 |
| Internal Debit Order | N$2.00 |
| External Debit Order | N$22.00 |

#### BankWise Account

Card-based Transmission account for individuals over 18 earning up to N$7,000 per month or up to N$84,000 per annum. Pricing options: PAYU or EPO (EPO newly available on this account per guide).

EPO benefits published:

- Free electronic transactions
- Free Cash at Till
- Withdraw up to N$1,000 at a local FNB ATM, CashPlus or Cash at Till for FREE
- Free electricity purchases
- Free airtime purchases

Other BankWise benefits: free funeral cover N$2,500; free debit order switching; complimentary Online Banking, Cellphone Banking, FNB App; free inContact; access to investment and insurance products.

| Item | BankWise PAYU (published table) |
|---|---|
| Monthly Account Fee | N$19.00 |
| Visa Debit Card Purchase (local) | Free |
| Visa International Debit Card Purchases | 3.00% |
| Cash Withdrawal FNB ATM | N$14.50 per N$500 |
| Cash Withdrawal Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) |
| Cash Withdrawal FNB Branch | N$109.00 + 4.00% |
| International Branch/ATM Cash Withdrawal | N$68 + 3% |
| Cashback at Point of Sale | N$3.50 |
| CashPlus Withdrawals | N$50–N$2,000: N$3.50; N$2,001–N$4,000: N$10.00; greater than N$4,000: N$15.00 |
| Internal Debit Order | N$2.00 |
| External Debit Order | N$22.00 |

| Item | BankWise EPO (Transmission Account Pricing table) |
|---|---|
| Monthly Account Fee | N$94.00 |
| Visa Debit Card Purchase (local) | Free |
| Visa International Debit Card Purchases | 3.00% |
| Cash Withdrawal FNB ATM | Up to N$1,000 may be withdrawn for free |
| Cash Withdrawal Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) |
| Cash Withdrawal FNB Branch | N$109.00 + 4.00% |
| International Branch/ATM Cash Withdrawal | N$68 + 3% |
| Cashback at Point of Sale | Free |
| CashPlus Withdrawals | N$50–N$2,000: N$3.50; N$2,001–N$4,000: N$10.00; greater than N$4,000: N$15.00 |
| Internal Debit Order | Free |
| External Debit Order | Free |

#### DigiPlus Account

Bank from anywhere; zero monthly account fee. USSD start path published on DigiPlus pages: dial *140*321#. Sandbox does not operate DigiPlus kiosks.

| Item | DigiPlus |
|---|---|
| Monthly Account Fee | Free |
| FNB ATM Cardless withdrawal | N$13.50 per N$500 |
| CashPlus Agents | N$50–N$2,000: N$4.00; N$2,001–N$4,000: N$10.00; greater than N$4,001: N$15.00 |
| Transfers Cellphone Banking and FNB App | Free |
| 3rd Party Payments (Cellphone Banking and FNB App) | Free |
| Pay2Cell (FNB to FNB) | Free |
| Instant Pay | N$30.00 |
| Cash Deposit at CashPlus | Free |
| Prepaid Airtime | N$2.10 |
| Prepaid Electricity | Free |
| DStv and Box Office Payment | N$4.10 |
| Balance Enquiries (Cellphone Banking and FNB ATM) | Free |
| Account Confirmation Letter | Free |
| FNB ATM Declined Transaction Fee | Free |

DigiPlus eWallet Send Money (same bands as standard):

| Amount | App / Online Banking / ATM | Cellphone Banking |
|---|---|---|
| N$20 to N$500 | N$12.00 | N$10.00 |
| N$501 to N$2,000 | N$15.00 | N$13.00 |
| N$2,001 to N$4,000 | N$30.00 | N$28.00 |
| N$4,001 to N$5,000 | N$40.00 | N$38.00 |

Published DigiPlus limits (product pages folded with pricing): monthly transaction limit N$25,000; no minimum balance but a deposit is needed to activate; age 18+ with valid ID.

#### Gold Cheque Account (Gold Lifestyle Account)

Seed name Gold Cheque Account. Pricing guide product name: Gold Lifestyle Account. Qualify: earn between N$7,000 and N$25,000 per month or N$84,000 to N$299,999 per annum. Pricing options PAYU or EPO.

EPO benefits: free electronic transactions; free electricity; free airtime; withdraw up to N$2,000 at local FNB ATM, CashPlus or Cash at Till free.

Exclusive benefits: free debit order switching; free funeral cover N$2,500; complimentary Online Banking, Cellphone Banking, FNB App; free inContact; lending/investment/insurance access; earn up to N$1,120 cash back with FNB Rewards; qualify for Gold Credit Card.

| Item | Gold Lifestyle PAYU | Gold Lifestyle EPO |
|---|---|---|
| Monthly Account Fee | N$53.00 | N$172.00 |
| Visa Debit Card Purchase (local) | Free | Free |
| Visa International Debit Card Purchases | 3.00% | 3.00% |
| Cash Withdrawal FNB ATM | N$14.50 per N$500 | Up to N$2,000 may be withdrawn for free |
| Cash Withdrawal Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) | Same |
| Cash Withdrawal FNB Branch | N$109.00 + 4.00% | Same |
| International Branch/ATM Cash | N$68 + 3.00% | Same |
| Cashback at Point of Sale | N$3.50 | Free |
| CashPlus Withdrawals | N$50–N$2,000: N$3.50; N$2,001–N$4,000: N$10.00; greater than N$4,000: N$15.00 | Same |
| Internal Debit Order | N$2.00 | Free |
| External Debit Order | N$31.00 | Free |

#### Premier Cheque Account (Platinum Lifestyle Account)

Seed name Premier Cheque Account. Pricing guide product name: Platinum Lifestyle Account. Qualify: earn between N$25,000 and N$62,500 per month or N$300,000 to N$749,999 per annum. Pricing options PAYU or EPO.

EPO benefits: free electronic transactions; free electricity; free airtime; withdraw up to N$5,000 at local FNB ATM, CashPlus or Cash at Till free.

Exclusive benefits: free debit order switching; free funeral cover N$2,500; Platinum Credit Card path; dedicated premium contact-centre desk; complimentary channels; free inContact; earn up to N$1,720 cash back with FNB Rewards.

| Item | Platinum Lifestyle PAYU | Platinum Lifestyle EPO |
|---|---|---|
| Monthly Account Fee | N$83.00 | N$240.00 |
| Visa Debit Card Purchase (local) | Free | Free |
| Visa International Debit Card Purchases | 3.00% | 3.00% |
| Cash Withdrawal FNB ATM | N$14.50 per N$500 | Up to N$5,000 may be withdrawn for free |
| Cash Withdrawal Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) | Same |
| Cash Withdrawal FNB Branch | N$109.00 + 4.00% | Same |
| International Branch/ATM Cash | N$68 + 3.00% | Same |
| Cashback at Point of Sale | N$3.50 | Free |
| CashPlus Withdrawals | N$50–N$2,000: N$3.50; N$2,001–N$4,000: N$10.00; greater than N$4,000: N$15.00 | Same |
| Internal Debit Order | N$2.00 | Free (EPO unlimited electronic transactions paragraph; Platinum EPO cell blank in extract) |
| External Debit Order | N$31.00 | Free (same EPO paragraph; Platinum EPO cell blank in extract) |

#### Future Account

Transmission account for customers under 18. Monthly Account Fee Free (Transmission Account Pricing table). Free local Debit Card Purchases; free withdrawals up to N$1,000 at any local FNB ATM; complimentary Online Banking, Cellphone Banking, FNB App. External Debit Order N$22.00; Internal Debit Order N$2.00 on that table.

#### LifeStart Student Account (Documented-gap in seed balances; fees published)

Full-time or part-time tertiary students aged 18 to 24. Monthly Account Fee N$7.00 (Transmission Account Pricing table). Free local Debit Card Purchases; free withdrawals up to N$1,000 at any local FNB ATM; complimentary channels; free inContact; free funeral cover N$2,500; access to student loans, investments, insurance. International Branch/ATM Cash Withdrawal on that table: N$16.50 per N$500 (differs from N$68+3% on neighbouring columns).

#### Senior Lifestyle Account (Documented-gap in seed balances; fees published)

For customers 55 years or older. Monthly Account Fee Free (Fee Saver column). No minimum balance; 15 FREE electronic transactions per month (card purchases, debit orders, electronic payments and transfers, airtime, electricity, and two branch withdrawals) per marketing benefits; lifestyle table: FNB ATM N$14.50 per N$500; Cashback POS N$3.50; Internal DO N$2.00; External DO N$31.00. Free funeral cover N$2,500; free debit order switching; free channel subscriptions; free inContact.

#### Private Clients and Private Wealth (Documented-gap in seed balances; fees published)

| Item | Private Clients EPO | Private Wealth Lifestyle EPO |
|---|---|---|
| Monthly Account Fee | N$315.00 | N$630.00 |
| Visa Debit Card Purchase (local) | Free | Free |
| Cash Withdrawal FNB ATM | Up to N$8,000 may be withdrawn for free | Free (unlimited local FNB ATM / CashPlus / Cash at Till per benefits) |
| Cash Withdrawal Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) | Same |
| Cashback at Point of Sale | Free | Free |
| Internal / External Debit Order | Free / Free | Blank cells in extract — EPO benefit text covers free electronic transactions including debit orders; do not invent a separate PAYU-style amount |

Private Clients: earn N$62,500 to N$125,500 per month or N$750,000 to N$1,499,999 per annum, or NAV N$10 million. Private Wealth: earn from N$1.5 million or NAV N$15 million or more. Benefits include free debit order switching, free funeral cover N$2,500, complimentary channels, free inContact, dedicated banker/analyst, Rewards cash-back caps N$2,350 / N$3,050, Private Wealth 5 free eWallet sends.

## Cards

### Credit Card

Monthly account fees (standard / linked card):

| Card | Standard | Linked Card |
|---|---|---|
| FNB Private Wealth Credit Card | N$126.00 | Free |
| FNB Private Clients Credit Card | N$106.00 | Free |
| FNB Platinum Credit Card | N$95.00 | N$18.50 |
| FNB Gold Credit Card | N$48.00 | N$18.50 |

Value-adds published as Free on these cards: Comprehensive Global Travel Insurance; Online Banking (except payments); Automatic Debt Protection; inContact; emailed statements; Lost Card Protection; Cellphone Banking subscription.

Automatic Debt Protection cover amounts: Gold N$10,000; Platinum N$12,000; Private Clients / Private Wealth N$20,000.

Selected credit card transaction fees:

| Item | Fee |
|---|---|
| Cash Withdrawal FNB ATM | N$14.50 per N$500 |
| Other Bank ATM | N$7.20 + N$13.70 per N$500 (Max N$35) |
| Consultant Assisted (FNB Branch) | N$109.00 + 4.00% of value |
| International ATM Withdrawals | N$68.00 + 3.00% of value |
| Credit Card Purchases / Budget Purchases | Free |
| International Currency Conversion Fee | 2.75% of value |
| Prepaid Airtime | N$2.60 |
| Prepaid Electricity | Free |
| Inter-account Transfers to FNB | Free |
| Card Replacement Fee | N$174.00 |
| Late Payment Fee | N$50.00 |
| Over Limit Fee | N$50.00 |
| Budget Facility Setup Fee | N$55.00 |
| Excess Lounge Visit Fee | N$400.00 |

From 1 July 2025, qualifying Platinum, Private Clients and Private Wealth Credit Card holders continue to receive a monthly allocation of complimentary visits to participating SADC and Namibian lounges (guide wording).

## Loans and Deposits

### Savings Account / Tax-Free Savings / Fixed Deposit

Seeded as balance products. Detailed savings rates and fixed-deposit tiers are not fully retained in the pricing-guide extract used for this pack. Quote rates only when a current rates page is folded later; do not invent.

### Personal Loan / Home Loan / EasyBond / Vehicle and Asset Finance

Seeded AIS stubs. Home Loans section exists in the retail guide; amortization and approval are Documented-gap in Buffr Sandbox.

### Global Account

Seeded FOREX stub. International banking FX fees appear in the retail guide; multi-currency settlement is Documented-gap in sandbox.

## Business accounts

Seed name BusinessWise Account. Business guide also publishes Gold / Platinum / Enterprise business accounts.

| Business account | Published monthly fee / positioning |
|---|---|
| FNB Gold Business Account | Monthly Account Fee N$74.00; basic transactional banking |
| FNB Platinum Business Account | Monthly Account Fee N$136.00; turnover band about N$5m–N$10m with relationship manager |
| FNB Enterprise Business Account | Monthly Account Fee N$159.00; relationship-manager supported |

Businesses with annual credits N$1.3 million or less: cash deposit fees at CashPlus / branch / ADT on those accounts are Free (guide). Single Fee Pricing Options (SFPO) offer a fixed monthly fee for a bundled number of transactions. Electronic payments via FNB App N$5.00 per transaction (business highlight).

Selected business PAYU-style lines:

| Item | Fee |
|---|---|
| Instant Pay | N$30.00 |
| Prepaid airtime (digital channels) | N$2.60 |
| Prepaid electricity (digital channels) | Free |
| Electronic transfers (FNB ATM, App, Online) | N$2.00 |
| Electronic Payment Recall | N$250.00 |
| Payments (FNB App and Cellphone Banking) | N$5.00 |
| FNB ATM Payments | N$14.50 |
| Internal Debit order | FREE |
| External Debit order | N$32.45 |
| Cash withdrawal FNB ATM | N$14.50 per N$500 (PAYU) |
| Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35.00) |
| International ATM | N$68.00 + 3.00% |
| Cashback at POS | N$3.50 |
| CashPlus withdrawals N$0–N$2,000 | N$3.50 |
| CashPlus N$2,001–N$4,000 | N$10.00 |
| CashPlus greater than N$4,000 | N$15.00 |
| eWallet Send Money N$20–N$500 | N$12.00 (App/Online/ATM column) |
| eWallet Send Money N$501–N$2,000 | N$15.00 |
| eWallet Send Money N$2,001–N$4,000 | N$30.00 |
| eWallet Send Money N$4,001–N$5,000 | N$40.00 |
| eWallet reversals | N$25.00 |
| eWallet withdrawal at POS/CashPlus | Free |
| Card replacement | N$174.00 |
| Commercial Credit Card monthly | N$49.00 (standard column) |

Cash deposit (consultant assisted branch): base N$7.50 + tiered % (N$0–N$5,000: 4.01%; N$5,001–N$15,000: 3.59%; N$15,001–N$50,000: 3.46%; greater than N$50,000: 3.31%). ADT cash deposit: N$8.50 + 1.25%.

## Standard personal pricing (cross-cutting)

Applies unless a product table says otherwise.

| Item | Fee |
|---|---|
| Third Party Payments (FNB ATM) | N$14.50 |
| Third Party Payments (Online Banking) | N$8.00 |
| Third Party Payments (FNB App, Cellphone Banking, GeoPayments) PAYU | N$5.00 |
| Third Party Payments (same channels) Future, Student, Senior | N$3.50 |
| Instant Pay | N$30.00 |
| DStv and Box Office Payment | N$2.60 |
| Consultant Assisted Payment (branch) | N$109.00 |
| Consultant Assisted Stop Payment (branch) | N$167.00 |
| Electronic Payment Recall | N$250.00 |
| Prepaid Airtime (digital) | N$2.60 |
| Prepaid Electricity (digital) | Free |
| Consultant Assisted Transfers (branch) | N$109.00 |
| Electronic Transfers (ATM, App, Online) | N$2.00 |
| Successful Collection (NamPay) | N$20.00 |
| Delayed Successful Collection | N$30.00 |
| Delayed Unsuccessful Collection | N$150.00 |
| Cellphone Banking subscription | Free |
| Monthly Statement (emailed) | Free |
| Posted Statement | N$38.00 per statement |
| Mini Statement Print (FNB ATM) | N$1.00 per page |
| PIN Replacement Fee | N$50.70 |
| Account Confirmation Letter | N$50.00 |
| Card Replacement Fee | N$174.00 |
| International Declines (ATM and POS) | N$6.00 |
| eWallet withdrawal @ POS/CashPlus | Free |
| eWallet reversals | N$25.00 |
| eWallet ATM cash withdrawals | First withdrawal free; thereafter N$14.00 per withdrawal |

eWallet Send Money (standard personal):

| Amount | App / Online Banking / ATM | Cellphone Banking |
|---|---|---|
| N$20 to N$500 | N$12.00 | N$10.00 |
| N$501 to N$2,000 | N$15.00 | N$13.00 |
| N$2,001 to N$4,000 | N$30.00 | N$28.00 |
| N$4,001 to N$5,000 | N$40.00 | N$38.00 |

## Terms documents: credit card and personal loan

Source: FNB Namibia's published credit card scheme agreement for consumers (12 pages), its business credit card terms (7 pages) and its personal loan agreement terms and conditions. These were extracted by keyword and read around the key clauses; they were not read line by line. They carry no fee amounts, which stay in the July 2025 pricing guides.

| Topic | Published rule |
|---|---|
| PIN | A PIN is issued with the card and can be changed at any FNB ATM; the card and PIN are kept apart and secret |
| Foreign currency | A transaction in a currency other than Namibian dollars is converted to Namibian dollars |
| Lost Card Protection | Included in the annual card fee; covers unauthorised and fraudulent use after loss or theft except PIN-based transactions |
| Reporting delay | A delay in reporting a lost or stolen card is treated as negligence and the cardholder must prove otherwise; unauthorised use with the card and PIN stays with the customer |
| Interest-free period | Cards with an interest-free period charge no interest on purchases when the full statement balance is paid by the due date; some transaction types carry interest from the transaction date |
| Debit interest | Calculated daily, capitalised and charged monthly; credit interest can be tiered and is shown on the monthly statement |
| Business card | Every business card account has an interest-free period unless excluded; the bank sets the credit limit on the business control account; a deed of suretyship can be required |
| Amendments | Binding 21 days after the bank sends notice |
| Arrears | Legal fees on the attorney and own client scale |
| Personal loan prepayment | Early payment carries no penalty fee; payments go first to arrears, then interest, then fees, then the loan amount |
| Settlement quotation | Free, given within 5 business days of the request and payable within 5 business days of delivery |
| Personal loan default | A 10 day notice can run together with a 20 day default period; the customer can reinstate by paying the missed payments plus default charges and reasonable recovery costs |
| Late payment | Interest at the rate on the credit agreement |
| Changes and notices | Written notice of at least 15 business days for a change to a loan agreement; posted notices count as received 7 days after posting |
| Disputes | Alternative dispute resolution or an ombudsman |

Sandbox runtime stays Documented-gap for card and loan rules; the seeded accounts return balances only.

## Terms documents: channels, eWallet, merchants and rewards

Source: FNB Namibia's published cellphone banking and online banking terms, general terms and conditions, eWallet send money terms and FAQ, savings pocket rules, e-commerce facility and Speedpoint merchant terms, contactless and Online Secure FAQs, the merchant fraud brochure, the cash flow relief terms, foreign exchange terms, the home owners guide, the rewards and commercial cash back terms, the private clients brochure, the unit trust minimum holding notice and the senior travel cover wording. They were extracted by keyword and read around the key clauses; none was read line by line. Fee amounts stay in the pricing guides.

| Topic | Published rule |
|---|---|
| Cellphone banking | A 5 digit MOPIN protects the service; anyone holding the MOPIN and the registered phone is treated as the customer; the network operator's fee applies; the bank can end the service without notice if the MOPIN is compromised; the terms describe reimbursement of fraud losses after investigation when the listed safety measures were followed |
| Online banking | A one time PIN can be required for some transactions; customers with a linked app get an app notification instead of an SMS PIN; the customer can end the agreement within 7 days after a change takes effect |
| General terms | Fees are non-refundable unless stated; a posted notice counts as received 14 days after posting; funds handed to staff other than tellers are not covered |
| eWallet send money | Maximum eWallet balance N$2,000; maximum send N$2,000 per channel (online banking, cellphone banking, app and ATM); limits can be reduced when the system suspects fraud; the recipient activates the eWallet within 13 days of the send; the transaction fee is not refunded; no interest on balances; a reversal request can carry a charge; the recipient takes cash at an FNB ATM after dialling *140*392# and receiving a temporary ATM PIN |
| Savings pocket | Only limited transaction types are allowed; the balance earns interest at the published rate, which the bank can change at any time; tax applies to the interest |
| Contactless card | The same safeguards as chip and PIN; no extra fee; a PIN can still be requested; below N$100 no inContact SMS is sent but a notification is |
| Online Secure | A one time PIN or an app approval can be required for online purchases; an additional card holder can register a cellphone number for the PIN |
| E-commerce merchants | Only Namibian dollar transactions; chargeback protection applies only to 3D-Secure authenticated transactions; a merchant that disables 3D-Secure carries the chargebacks; some virtual transaction types never get the liability shift |
| Speedpoint merchants | The merchant is liable for loss of or damage to the device; a PIN is requested above a threshold amount; manual entry and mail or telephone order transactions can be charged back; the terms define a surcharge as a charge to the customer on the cash portion of a purchase with cash |
| Merchant fraud brochure | Describes skimming, refund fraud, card swapping and orders where billing and shipping details differ |
| Cash flow relief loans | Interest continues to run during the relief period and is capitalised monthly |
| Foreign exchange | The online banking how-to guide sets the spot value date at 2 business days after capture; orders stay valid for at most 12 months; a stated limit of N$25,000 in Namibian dollar cash applies; transactions follow the Authorised Dealer Manual |
| Home loans | The guide lists a fixed interest rate option, 6 months of bank statements for business applicants, and legal and registration fees paid to the lawyer |
| FNB Rewards | A member is a natural person over 18 who is a legal resident of Namibia and holds a qualifying account; rewards awarded in error can be reversed; a member the bank has removed cannot rejoin without approval |
| Commercial cash back | Up to N$166 a month, which can double with a linked card and minimum spend; rates and totals have percentage limits; an objection is raised within 48 hours of a notice |
| Private clients | The brochure states monthly cash back of up to N$527.50 and N$985 on the two private tiers and lounge access |
| Unit trusts | The trust deed notice sets a minimum holding of N$75,000, with 3 months' notice before units below that are repurchased |
| Senior travel cover | The 70 to 75 year travel insurance wording is priced in rand, not Namibian dollars |

Sandbox runtime stays Documented-gap for all of the above.

## Terms documents: cellphone limits, rewards tiers, relief and merchant terms

Source: FNB Namibia's published cellphone banking FAQ, rewards FAQ, SME cash flow relief terms (2020), loan credit life insurance terms, the transactional, commercial and business account terms and the merchant acquiring general terms. They were extracted by keyword and read around the key clauses; none was read line by line.

| Topic | Published rule |
|---|---|
| Cellphone banking limits | A daily payment limit of N$20,000 to anyone or any account; temporary ATM PIN withdrawals up to N$2,000; purchase limits of N$2,000 a day and N$10,000 a month |
| Rewards eligibility | The FAQ sets monthly qualifying income or three month average deposits at N$5,000 (Gold), N$17,500 (Platinum), N$40,000 (Private Client) and N$60,000 (Private Wealth); these differ from the income bands in the July 2025 guide used elsewhere in this pack, so prefer the guide |
| Rewards ceilings | Maximum monthly earn N$1,120 (Gold), N$1,720 (Platinum), N$2,350 (Private Clients) and N$3,050 (Private Wealth) |
| SME cash flow relief (2020) | If the March and April 2020 instalments were not overdue, no capital, interest or fees were payable for the next 3 consecutive months; the terms are dated and closed |
| Loan credit life | Excludes intentional self-inflicted injury or suicide within the first 2 years; a 30 day period of grace; a 30 day deferred period before the monthly instalment benefit |
| Business account terms | A service fee is charged per payment instruction honoured; a payment can be recalled only if the recipient account is at FNB and the recipient consents in writing; a cheque value is credited only after payment is confirmed, for a fee; contactless limits follow the customer profile and the bank can change them; interest is calculated on the daily ledger balance; the customer checks every statement entry at once; a change of address takes effect 14 days after receipt |
| Merchant acquiring terms | Either side can end the agreement with at least one calendar month's notice; a transaction authorised for one amount and charged for another is the merchant's loss; the merchant carries losses from fraudulent transactions it processes |

Sandbox runtime stays Documented-gap for all of the above.

## Example questions

- What is the monthly fee on CardWise Zero?
- What is BankWise monthly fee on PAYU?
- DigiPlus monthly fee and ATM cardless withdrawal fee?
- Gold Lifestyle income band and free ATM withdrawal allowance on EPO?
- Platinum Lifestyle income band?
- Gold vs Platinum credit card monthly fees?
- eWallet Send Money fee for N$1,000 on the App?
- Business Gold monthly account fee?
- Is electricity prepaid free on digital channels?
- Account confirmation letter fee on standard personal pricing?

## Sandbox note

Buffr Sandbox seeds the catalogue above as synthetic ASPSP products. It does not price live FNB ledgers. Quote published fees from this file; execute money movement only on sandbox rails under institution_code=FNB. Prefer Retail Pricing Guide July 2025 (effective 1 July 2025) and Business Pricing Guide July 2025.

## Standard pricing deep extract (Retail July 2025)

### Payments, purchases and transfers

| Item | Fee |
|---|---|
| Third Party Payments (FNB ATM) | N$14.50 |
| Third Party Payments (Online Banking) | N$8.00 |
| Third Party Payments (FNB App, Cellphone Banking, GeoPayments) PAYU | N$5.00 |
| Third Party Payments (FNB App, Cellphone Banking, GeoPayments) Future, Student, Senior | N$3.50 |
| Instant Pay | N$30.00 |
| DStv and Box Office Payment | N$2.60 |
| Consultant Assisted Payment at an FNB Branch | N$109.00 |
| Consultant Assisted Stop Payment at an FNB Branch | N$167.00 |
| Electronic Payment Recall | N$250.00 |
| Prepaid Airtime Purchases (Cellphone, ATM, App, Online) | N$2.60 |
| Prepaid Electricity Purchases (Cellphone, ATM, App, Online) | Free |
| Consultant Assisted Transfers (FNB Branch) | N$109.00 |
| Electronic Transfers (FNB ATM, App, Online) | N$2.00 |

### CMA fees (personal standard)

| Band | Inward | Outward |
|---|---|---|
| Less than N$1,000,000 | N$25.00 | N$25.00 |
| Greater than N$1,000,000 to N$5,000,000 | N$35.00 | N$35.00 |
| Greater than N$5,000,000 | N$150.00 | N$150.00 |

### NamPay collection fees (personal standard)

| Item | Fee |
|---|---|
| Successful Collection | N$20.00 |
| Delayed Successful Collection | N$30.00 |
| Delayed Unsuccessful Collection | N$150.00 |

### Statements, enquiries, convenience

| Item | Fee |
|---|---|
| Monthly Statement (emailed) | Free |
| Daily statement print | N$1.00 per page |
| Weekly statement print | N$1.00 per page |
| Monthly statement print | N$1.00 per page |
| Mini Statement Print (FNB ATM) | N$1.00 per page |
| Mini Statement (Cellphone Banking) | Free |
| Provisional Statement (FNB Branch) | N$1.00 per page |
| Posted Statement | N$38.00 per statement |
| FNB ATM Balance Enquiry (View) | Free |
| Other Bank ATM Balance Enquiry | N$1.60 |
| Cellphone Banking and FNB App Balance Enquiry | Free |
| PIN Replacement Fee | N$50.70 |
| Account Confirmation Letter | N$50.00 |
| Card Replacement Fee | N$174.00 |
| FNB Declined Electronic Transaction Fee | Free |
| Other Bank ATM Declined Transaction Fee (insufficient funds or daily limit exceeded) | Free |
| International Declines (ATM and Point of Sale) | N$6.00 |

### Credit card statements and penalties (July 2025)

| Item | Fee |
|---|---|
| Monthly Statement (Email) | Free |
| Monthly Statement (Post) | N$38.00 |
| Dual Statement (Email and Post) | N$25.00 |
| FNB ATM Mini-Statement | N$1.00 per page |
| Branch Statement Reprint | N$1.00 per page |
| Historical Statements | N$1.00 per page |
| Electronic Balance Enquiry | Free |
| Other Bank ATM Balance Enquiry | N$1.60 |
| International ATM Balance Enquiry | N$1.60 |
| Changes to Account Limits | Free |
| Special Arrangement Fee | N$410.00 |
| Balance Transfer early settlement within 6 months | Free |
| Reschedule Fee | Free |
| Card Delivery to nearest FNB Branch | Free |
| Declined Transaction Fee | Free |
| Voucher Retrieval Local | N$126.00 |
| Voucher Retrieval International | N$336.00 |

### Business cash withdrawal tiers (PAYU)

| Item | Fee |
|---|---|
| Cash Flat OTC N$0–N$5,000 | N$109.00 + 4.00% |
| Cash Flat OTC N$5,001–N$15,000 | N$109.00 + 3.53% |
| Cash Flat OTC N$15,001–N$50,000 | N$109.00 + 3.38% |
| Cash Flat OTC greater than N$50,000 | N$109.00 + 3.23% |

### EPO education (retail)

On EPO, published free electronic behaviours include: swipe debit card at till points free; pay other banks, set debit orders and scheduled payments Online or with the FNB App; purchase prepaid airtime Online or with the FNB App free; transfer funds between own accounts Online or with the FNB App free.
