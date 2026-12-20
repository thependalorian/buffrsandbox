---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: ned_bian_ba_products
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Products
bian_service_domain: Current Account; Deposit; Card; Loan; Payment Order
institution: Nedbank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from Nedbank Namibia Banking Fees 2025, Basic Banking Fees 2025, and Transactional Product Guide 2025/26 under source_consumed. Namibia Silver / Gold / Platinum naming only. SA Savvy rejected. Not a CBS. Not licensed advice.
source_files:
  - source_consumed/pricing/banking_fees_2025.md
  - source_consumed/pricing/basic_banking_fees_2025.md
  - source_consumed/pricing/transactional_product_guide_2025_fees.md
  - source_consumed/products/silver_account.md
  - source_consumed/products/gold_account.md
  - source_consumed/products/platinum_account.md
  - source_consumed/channels/mobimoney_client_guide.md
  - source_consumed/channels/mobimoney_page.md
  - source_consumed/reject/sa_savvy_bleed.md
last_reviewed: 2026-11-09
embed: false
---

# Products — Nedbank Namibia

BIAN Business Area: Products. Fee tables below are taken from Banking Fees 2025 (effective 3 March 2025 to 1 March 2026), Basic Banking Fees 2025, and the Transactional Product Guide 2025/26 held under source_consumed. Do not invent NAD amounts. Do not use SA Savvy naming.

## Fee authority

- Package monthly fees and package transaction columns: Transactional Product Guide 2025/26.
- Basic Bank Account detailed card/USSD rows: Basic Banking Fees 2025.
- Shared retail lines (Send Money bands, stop payment, card replacement, savings min balance): Banking Fees 2025.
- When a marketing page and the product guide disagree on a package monthly fee, the product guide wins.
- Blank cells in the guide extract are Documented-gap — do not fill them from another package.

## Sandbox seeded catalogue

| Product | Category | Fidelity |
|---|---|---|
| Basic Bank Account | TRANSACTIONAL | Seeded |
| Silver PAYU | TRANSACTIONAL | Seeded |
| Gold Bundle | TRANSACTIONAL | Seeded |
| Gold PAYU | TRANSACTIONAL | Seeded |
| Platinum Bundle | TRANSACTIONAL | Seeded |
| Platinum PAYU | TRANSACTIONAL | Seeded |
| Young Professional | TRANSACTIONAL | Seeded |
| Senior Account | TRANSACTIONAL | Seeded |
| Youth Account | YOUTH_STUDENT | Seeded |
| Student Account | YOUTH_STUDENT | Seeded |
| Diamond Savings | SAVINGS | Seeded |
| MobiMoney wallet | WALLET | Seeded (channel wallet; not ASPSP ledger substitute) |

Open banking uses institution_code=NED. SA Savvy products are rejected for this Namibia pack.

## Consumer Banking

### Basic Bank Account (N$0 Basic Banking)

Criteria on the guide: net monthly income of N$2,999 or less; age 18 or older; ID. Basic Banking Fees: monthly account fee Free; minimum opening balance N$20; qualifying criteria monthly net income of N$2,999 or less.

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$0 / Free |
| Cash deposit | Free |
| Cash withdrawal Nedbank ATM | First 3 monthly withdrawals free, thereafter N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local) | N$6 |
| Point-of-sale purchase (international) | N$5.50 + N$3 per N$100 |
| Debit order internal / external | N$17 / N$32 |
| Online Banking subscription | Free |
| Online Banking payment Nedbank / non-Nedbank | Free / N$15 |
| Money app beneficiary payment | N$13.50 |
| Money app interaccount transfer | Free |
| Money app prepaid airtime / electricity | N$2.20 / Free |
| USSD beneficiary payment | N$4.70 |
| USSD interaccount transfer | Free |
| USSD prepaid airtime / electricity | N$2.20 / Free |
| First ATM card / replacement | Free / N$202 |
| Balance enquiry local / international | Free / N$6 |
| International declines (ATM and POS) | N$6 |
| SMS and email notifications | Free |
| Cellphone Banking subscription | Free |

Cash-deposit free note (Banking Fees / Basic): individuals and SMEs with annual turnover of N$1.3 million or less — no cash deposit fee; above that, business cash deposit fee applies (amount Documented-gap in the extract rows that lost labels).

### Silver PAYU

Marketing: no income restrictions; primary account; 18+; ID / passport / birth certificate for minors. Guide monthly service fee N$20.

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$20 |
| Cash deposit | Free |
| Cash withdrawal Nedbank ATM | N$3.50 per N$100 (min N$9; max N$90) |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local) | N$6.80 |
| Point-of-sale purchase (international) | N$5.50 + N$3 per N$100 |
| Debit order internal / external | N$17 / N$32 |
| Online Banking subscription | N$32.50 |
| Online Banking payment Nedbank / non-Nedbank | N$15 / N$15 |
| Money app beneficiary payment | N$4.70 |
| Money app interaccount transfer | Free |
| Money app prepaid airtime / electricity | N$2.20 / Free |
| USSD beneficiary payment | N$4.70 |
| USSD prepaid airtime | N$2.20 |

Card on marketing page: Gold Cheque Card features (POS, ATM, CashOut, online). PayToday listed with Gold Cheque Card.

### Gold Bundle

Criteria: gross monthly income between N$3,000 and N$44,999; age 18+; ID and salary slip. Monthly service fee N$172.99.

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$172.99 |
| Cash deposit | Free |
| Cash withdrawal Nedbank ATM | N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local / international) | Free / Free |
| Debit order internal / external | Free / Free |
| Online Banking subscription | Free |
| Online Banking payment Nedbank / non-Nedbank | Free / Free |
| Money app beneficiary / interaccount / airtime / electricity | Free / Free / Free / Free |
| USSD beneficiary / interaccount / airtime / electricity | Free / Free / Free / Free |

Guide benefits text: free standing orders; free embedded funeral cover of N$10,000; Gold Cheque Card; credit/overdraft/personal loan subject to approval.

### Young Professional

Criteria: earn more than N$45,000 gross monthly; NQF 9; age 18–29; ID and salary slip. Monthly service fee N$227.

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$227 |
| Cash deposit | Free |
| Cash withdrawal Nedbank ATM | First 2 monthly free, thereafter N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local / international) | Free / Free |
| Debit order internal / external | Free / Free |
| Online Banking subscription / Nedbank / non-Nedbank payments | Free / Free / Free |
| Money app and USSD payment rows in guide | Free across listed cells |

### Platinum Bundle

Criteria: gross monthly income more than N$45,000; age 18+; ID and salary slip. Monthly service fee N$452. Young Professionals N$227 is a separate package column above.

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$452 |
| Cash deposit | Free |
| Cash withdrawal Nedbank ATM | First 2 monthly free, thereafter N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local / international) | Free / Free |
| Debit order internal / external | Free / Free |
| Online Banking subscription / Nedbank / non-Nedbank payments | Free / Free / Free |
| Money app and USSD payment rows in guide | Free across listed cells |

Marketing benefit: Paragon Lounge at Hosea Kutako International Airport applies to Platinum Credit Card only (guide footnote).

### Senior Account

Guide table monthly service fee N$75. Benefits prose: free unlimited card swipes, electronic payments, and ATM cash withdrawals; free Online Banking; Gold Cheque Card; credit interest from a minimum balance of N$10,000.

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$75 |
| Cash deposit | Free |
| Cash withdrawal Nedbank ATM | Free |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local) | Free |
| Point-of-sale purchase (international) | N$5.50 + N$3 per N$100 |
| Debit order internal / external | Free / Free |
| Online Banking subscription / Nedbank / non-Nedbank payments | Free / Free / Free |
| Money app and USSD payment rows in guide | Free across listed cells |

Exact age eligibility for Senior: Documented-gap beyond "golden years" marketing wording — branch.

### Youth Account

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$0 |
| Cash withdrawal Nedbank ATM | N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local / international) | Free / N$5.50 + N$3 per N$100 |
| Debit order internal / external | N$17 / N$32 |
| Online Banking subscription | N$32.50 |
| Online Banking payment Nedbank / non-Nedbank | N$15 / N$15 |
| Money app beneficiary / interaccount / airtime / electricity | N$13.50 / Free / N$2.20 / Free |
| USSD beneficiary / airtime | N$4.70 / N$2.20 |

Cash deposit cell blank in Youth column on the guide extract — Documented-gap. Age criteria: Documented-gap beyond product name — branch.

### Student Account

| Type of transaction | Fee |
|---|---|
| Monthly service fee | N$10.99 |
| Cash withdrawal Nedbank ATM | N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 |
| Cash withdrawal international | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Point-of-sale purchase (local / international) | Free / N$5.50 + N$3 per N$100 |
| Debit order internal / external | N$17 / N$32 |
| Online Banking payment non-Nedbank | Free |
| Money app beneficiary / interaccount / airtime / electricity | N$13.50 / Free / Free / Free |
| USSD beneficiary / airtime | Free / Free |

Online Banking subscription and Nedbank online payment cells are blank on the Student column in the extract — Documented-gap. Cash deposit cell blank — Documented-gap.

### Gold PAYU / Platinum PAYU / Diamond Savings

| Type of transaction | Gold PAYU | Platinum PAYU | Diamond Savings |
|---|---|---|---|
| Monthly service fee | N$82 | N$94 | N$30 |
| Cash deposit | Free | Free | Free |
| Cash withdrawal Nedbank ATM | N$3 per N$100 | N$3 per N$100 | N$3 per N$100 |
| Cash withdrawal non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) | Same | Same |
| Cash withdrawal Nedbank branch | N$88 + N$3 per N$100 | Same | Same |
| Cash withdrawal international | N$66 + N$3 per N$100 | Same | Same |
| CashOut | N$5 | N$5 | N$5 |
| Point-of-sale purchase (local) | N$11.50 | N$11.50 | N$11.50 |
| Point-of-sale purchase (international) | N$5.50 + N$3 per N$100 | Same | Same |
| Debit order internal / external | N$17 / N$32 | Same | Same |
| Online Banking subscription | N$62.50 | N$62.50 | N$62.50 |
| Online Banking payment Nedbank / non-Nedbank | N$15 / N$15 | Same | Same |
| Money app beneficiary / interaccount / airtime / electricity | N$13.50 / Free / N$2.20 / Free | Same | Same |
| USSD beneficiary / interaccount / airtime / electricity | N$4.70 / Free / N$2.20 / Free | Same | Same |

Platinum marketing page also states PAYU option available for N$94 per month — matches guide.

### Shared Banking Fees 2025 lines (current and savings unless package table overrides)

| Item | Fee |
|---|---|
| Opening / closing current or savings account | Free / Free |
| Savings minimum account balance | N$100 |
| Nedbank ATM cash withdrawal (generic current/savings row) | N$3 per N$100 |
| Another bank ATM cash | N$7.20 + N$13.70 per N$500 (max N$35) |
| First card / replacement lost or damaged | Free / N$202 |
| Stop orders | N$32 |
| Debit orders external / internal | N$32 / N$17 |
| Failed or reversed debit orders | 1.5% (min N$48; max N$200) |
| Stop payment | N$153 |
| Channel recall fee | N$358 |
| Online Banking subscription (generic) | N$32.50 |
| Third-party payments / electronic transfers | N$15 / N$15 |
| Prepaid electricity / airtime | Free / N$2.20 |
| Current account POS (generic) | N$11.50 |
| Savings POS local / international | N$11.50 / N$5.50 |
| International cross-border transaction (generic cell) | N$100 |
| Balance enquiry international / international declines | N$6 / N$6 |
| Branch cash withdrawal (retail banking row) | N$88 + N$3 per N$100 |

### Send Money bands (Banking Fees 2025)

| Amount | Fee |
|---|---|
| N$0–N$500 | N$12.50 |
| N$501–N$1,000 | N$24 |
| N$1,001–N$1,500 | N$32 |
| N$1,501–N$4,000 | N$37.50 |
| N$4,001–N$5,000 | N$38.50 |

### MobiMoney wallet

Client guide facts only:

- Wallet-based; ID/passport in Namibia + cellphone; no regular bank account required.
- USSD registration string *140*002#.
- No registration fee; no monthly management fee; no minimum balance.
- Cardless cash at Nedbank ATM via OTP after USSD “Withdraw at Nedbank ATM”.
- Limits printed: N$5,000 maximum daily deposit; N$5,000 maximum daily balance; N$5,000 daily cash withdrawal.
- Transfer between Nedbank account and wallet: Free.
- Buy electricity: Free. Buy water: N$2.30. Buy airtime and data: N$13.00. Bill payments: Free. Receive deposit into wallet: N$0.00.
- Send Money bands on the guide match Banking Fees Send Money bands above.
- Fee layout also prints “Send Money to ATM / Wallet — First monthly withdrawal free thereafter — N$11.99 per transaction” and separately “ATM withdrawal from Wallet — Free”. If the customer needs one ATM cash fee, quote both printed lines and hand to 081 959 2222 — do not pick one by assumption.
- Dormancy: unused for 6 months may get dormancy status.
- Contact: +264 81 959 2222; serviceplus@nedbank.com.na.

Sandbox does not operate live MobiMoney clearing.

### Loans and credit cards

Banking Fees extract lists home-loan, vehicle finance, overdraft, and credit-card headings. Several numeric cells lost their labels in the OCR layout. Quote only clearly paired lines:

| Item (paired in extract) | Fee |
|---|---|
| Residential home loans (value-based cell adjacent in extract) | 1.3% of value (min N$2,000; max N$7,000) — confirm with brochure when customer asks; OCR adjacency risk |
| Vehicle finance documentation-style cells | Prefer branch quote when label mapping is unclear |

Prefer Documented-gap over inventing credit-card monthly fees from unpaired OCR numbers. Sandbox loans/cards are AIS stubs unless separately seeded.

## Fee comparison (guide highlights)

| Package | Monthly | Own ATM | Local POS | Internal DO | External DO |
|---|---|---|---|---|---|
| Basic | N$0 | 3 free then N$3/N$100 | N$6 | N$17 | N$32 |
| Silver PAYU | N$20 | N$3.50/N$100 (min N$9 max N$90) | N$6.80 | N$17 | N$32 |
| Gold Bundle | N$172.99 | N$3/N$100 | Free | Free | Free |
| Young Professional | N$227 | 2 free then N$3/N$100 | Free | Free | Free |
| Platinum Bundle | N$452 | 2 free then N$3/N$100 | Free | Free | Free |
| Senior | N$75 | Free | Free | Free | Free |
| Student | N$10.99 | N$3/N$100 | Free | N$17 | N$32 |
| Youth | N$0 | N$3/N$100 | Free | N$17 | N$32 |
| Gold PAYU | N$82 | N$3/N$100 | N$11.50 | N$17 | N$32 |
| Platinum PAYU | N$94 | N$3/N$100 | N$11.50 | N$17 | N$32 |
| Diamond Savings | N$30 | N$3/N$100 | N$11.50 | N$17 | N$32 |

## Worked fee examples

| Question | Method | Result |
|---|---|---|
| Gold Bundle monthly | Guide | N$172.99 |
| Platinum Bundle monthly | Guide | N$452 |
| Young Professional monthly | Guide | N$227 |
| Silver PAYU monthly | Guide | N$20 |
| Basic third free own-ATM then N$1,000 | 3 free then N$3 per N$100 | After free uses: N$30 |
| Senior own-ATM | Guide | Free |
| Send Money N$750 | Band N$501–N$1,000 | N$24 |
| Card replacement | Banking Fees / Basic | N$202 |
| Stop payment | Banking Fees | N$153 |
| Is Savvy a Namibia product here? | Reject file | No — do not quote |

## Terms documents: general account terms

Source: Nedbank Namibia's published general terms and conditions of use (9 pages) and card terms (9 pages), extracted by keyword and read around the key clauses; they were not read line by line.

| Topic | Published rule |
|---|---|
| Statement disputes | A customer disputes a statement item within 30 days of the statement date |
| Unpaid debit order | One fee only, 1.5% of the debit order amount with a minimum of N$39 and a maximum of N$200, stated as set by Bank of Namibia regulation |
| Debit order timing | Funds should be in the account by 14:30 on weekdays and 09:30 on Saturdays; a debit order that fails for insufficient funds is not presented again |
| Credit tracking | A collector can track available funds for up to 14 days after a failed debit order; no fee is charged for credit tracking |
| Facility limits | The bank can give 5 working days' notice about overdraft or loan limits |
| Ending the relationship | The bank can end a relationship on 30 days' notice or less where circumstances warrant |
| Interest and legal costs | Debit interest is charged at the rate varied from time to time up to the statutory maximum; the customer pays legal costs of enforcement |
| Withholding tax | Interest earned can be subject to withholding tax under the applicable law |
| Instructions by fax or email | The terms warn that such instructions can be tampered with or intercepted; claims are limited to direct damages |
| Cards | The card terms set contract-rate interest, a lost-card protection fee, returned-payment, late-payment, over-facility and copy-document fees, and liability limits for unauthorised use; amounts sit in the fee guides |

Sandbox runtime stays Documented-gap for debit order and card rules.

## Terms documents: MobiMoney, contactless, online banking and foreign currency

Source: Nedbank Namibia's published MobiMoney terms and client guide, the Tap and Go FAQ, the online banking terms and function guide, the 2025 transactional product guide, the instalment sale terms, the NamPay FAQ, the foreign currency account brochure and agreement, the stockbroking brochure and the telephone, fax, email and SMS indemnity. They were extracted by keyword and read around the key clauses; none was read line by line. The code of banking practice (77 KB) was not opened.

| Topic | Published rule |
|---|---|
| MobiMoney wallet | Maximum daily deposit N$5,000, maximum daily balance N$5,000 and daily cash withdrawal N$5,000, with limits also set by the Financial Intelligence Centre; no sign up or monthly fee and no minimum balance; no interest on balances; the recipient activates within 48 hours; the transaction fee is not refunded; an SMS one time password is used at registration |
| Tap and Go | Payments of N$500 or less need no PIN; contactless keeps the chip and PIN protection; a transaction made with the PIN cannot be disputed and the customer is liable |
| Online and mobile banking | Monthly access and transaction fees follow the published website fees; the bank can suspend for fraud or suspected fraud; interest earned can carry withholding tax |
| Online function guide | A password is at least 8 characters; an SMS one time password is required for sensitive transactions, every beneficiary change and every once-off payment; up to 50 beneficiaries are listed per page; the payment limit for each transaction type shows on the payment screen |
| Transactional guide 2025 | Fees include VAT and apply from 3 March 2025 to 1 March 2026; the guide describes finance of up to N$250,000 and repayment of up to 72 months in one section and 12 to 60 months in another; some accounts give free unlimited card swipes and electronic payments |
| Instalment sale | The seller is Nedbank Namibia; finance charges are fixed only where the word fixed or non-variable is printed; the buyer insures the goods with the seller's interest noted |
| NamPay and debit orders | A dishonoured debit order fee follows the published fee guide; collectors can check funds for up to 14 days |
| Foreign currency account | A resident taxpayer aged 18 or over can invest up to NAD 1 million a year within the Single Discretionary Allowance with a tax good standing certificate not older than 3 months, and up to NAD 6 million a year with a tax clearance certificate for offshore investment; the bank needs 2 business days' notice of a transaction; credit balances earn no interest; debit interest follows a variable overnight benchmark rate; a service charge plus VAT applies per transaction |
| Stockbroking | The brochure is priced in rand: minimum investment R50,000 for self-directed trading with a R150 quarterly administration fee, and management fees of 1.20% to R3 million and 1.00% above it with a R625 minimum quarterly fee |
| Instruction indemnity | The customer accepts the risk that telephone, fax, email and SMS instructions can be altered or intercepted, and claims are limited to direct damages |

Sandbox runtime stays Documented-gap for all of the above.

## Terms documents: code of banking practice

Source: the Namibian code of banking practice as published by Nedbank Namibia (28 pages), extracted by keyword; it was not read line by line.

| Topic | Published rule |
|---|---|
| Complaints | A complaint is resolved within 15 business days and customers are urged to use the complaints management process |
| Disclosure | Customer information is disclosed without consent only in the code's listed cases, and otherwise after at least 20 business days' notice of the intention to disclose |
| Interest | Banks explain the effect of variable against fixed interest rates |
| Legal action | Before legal action the bank sends a written notice |
| Cards and PINs | Customers keep cards, PINs and passwords safe, and banks publish the contact details for lost or stolen cards and chequebooks |
| Debit orders | Keeping enough funds avoids the penalty fee for a rejected debit order |
| Copies | A fee can be charged for copies of statements |

Sandbox runtime stays Documented-gap for conduct rules.

## Example questions

- What is Gold Bundle monthly fee for 2025/26?
- Basic Bank Account free Nedbank ATM withdrawals per month?
- Silver PAYU versus Gold Bundle local POS fee?
- Platinum Bundle versus Young Professional monthly fee?
- Senior Account own-ATM cash fee?
- Student Account monthly fee?
- Send Money fee for N$1,200?
- Does MobiMoney need a Nedbank bank account?
- MobiMoney daily withdrawal limit?
- Is SA Savvy in this pack?

## Seeded vs Documented-gap

Seeded packages are listed in the catalogue. Unpaired OCR amounts under advances/FX/guarantees, blank Student/Youth cells, Senior age proof process, and live MobiMoney clearing are Documented-gap. Never invent fees to fill blanks.

The Agric Banking Bundle (landscape NED-SS-03, crawl evidence only) is Documented-gap: no fee table is held, no seed row exists and no balance is simulated.

## Basic Banking Fees reprint (Basic account detail)

| Item | Fee |
|---|---|
| Opening / closing | Free / Free |
| Qualifying criteria | Monthly net income of N$2,999 or less |
| Monthly account fee | Free |
| Minimum opening balance | N$20 |
| Minimum / maximum ongoing balance | None / None |
| Funds accessibility | 24 hours |
| Tiered interest rate | Yes (rate table Documented-gap) |
| Cash deposit | Free |
| Nedbank ATM cash | First 3 monthly free, thereafter N$3 per N$100 |
| Branch cash | N$88 + N$3 per N$100 |
| Other-bank ATM | N$7.20 + N$13.70 per N$500 (max N$35) |
| CashOut | N$5 |
| First ATM card / replacement | Free / N$202 |
| Local debit card purchase | N$6 |
| International card purchase | N$5.50 + N$3 per N$100 |
| Debit orders internal / external | N$17 / N$32 |
| Online Banking subscription | Free |
| Electronic payment Nedbank / other | Free / N$15 |
| Cellphone Banking subscription | Free |
| USSD beneficiary / interaccount / electricity / airtime | N$4.70 / Free / Free / N$2.20 |
| SMS and email notifications | Free |

Open Basic at any Nedbank branch with valid Namibian ID (Basic Banking Fees closing note).

## Guide benefit reprints (not fee inventions)

| Package | Published benefit text |
|---|---|
| Basic | 3 free ATM withdrawals; free app and IB subscription; free own-account transfers and electronic payments to Nedbank; free Cellphone Banking *140*001#; debit card for online, PayToday, CashOut |
| Gold Bundle | Free internal/external debit orders; free standing orders; free own-account transfers and account payments; free POS; free Cellphone Banking / Money App / Online Banking; free embedded funeral cover N$10,000 |
| Platinum Bundle | Free standing orders; free internal/external debit orders; free POS; free own-account transfers and electronic payments; free Cellphone Banking / Money App / Online Banking; 2 free ATM withdrawals; Paragon Lounge note for Platinum Credit Card only |
| Young Professional | Same free electronic themes as Platinum column; 2 free ATM withdrawals; NQF 9; age 18–29 |
| Senior | Free unlimited card swipes, electronic payments, and ATM cash withdrawals per benefits prose; free Online Banking; credit interest from min balance N$10,000 |

## More worked examples

| Question | Result |
|---|---|
| Basic qualifying income | Net monthly N$2,999 or less |
| Gold Bundle funeral cover | N$10,000 embedded (guide benefits) |
| Platinum PAYU monthly | N$94 |
| Gold PAYU monthly | N$82 |
| Diamond Savings monthly | N$30 |
| Student monthly | N$10.99 |
| Silver PAYU Nedbank ATM N$300 | N$3.50×3=N$10.50; min N$9 → N$10.50 |
| Send Money N$4,500 | Band N$4,001–N$5,000 → N$38.50 |
| MobiMoney water purchase | N$2.30 |
| MobiMoney airtime and data | N$13.00 |
| Channel recall | N$358 |
| Stop payment | N$153 |
