---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: bw_bian_ba_operations
tier: tier_a_digital_channels
audience: personal
topic_code: payments_ops
bian_business_area: Operations
bian_service_domain: Payment Orchestration; Payment Confirmation; Customer Billing; Term Deposit Framework Agreement; Customer Position; Fraud Evaluation
handoff: Contact Centre 061 299 1200 or nearest branch; business desk; CIB RM as sectioned
surface_id:
  - surface.knowledge_answer
  - surface.balance_card
  - surface.transfer_row
  - surface.pay_confirmation
  - surface.easywallet_send
  - surface.instant_payment
  - surface.bill_pay
  - surface.prepaid
  - surface.mtc_contract
  - surface.notice_form
  - surface.proof_of_payment
  - surface.cross_border
  - surface.out_of_app_guidance
source_note: Curated BIAN Business Area Operations - manual synthesis from BW crawl. Customer-visible behaviour only. Fee tables embedded from poster 25 June 2026 current column.
source_files:
  - personal_pages_nampaysystem_aspx.md
  - personal_eftrules_aspx.md
  - personal_pages_discontinuation_of_cross_border_payments_aspx.md
  - personal_pages_discontinuation_20of_20cross_20border_20payments_aspx.md
  - archive/personal_pages_news_bank_windhoek_pioneers_wallet_to_wallet_instant_payment_transfers_asp.md
  - archive/personal_pages_news_rewriting_namibia_s_financial_future_through_digital_wallets_aspx.md
  - archive/personal_pages_news_rewriting_namibia_e2_80_99s_financial_future_through_digital_wallets_.md
  - business_pages_business_services_businesswallet_businesswallet_aspx.md
  - personal_pages_personal_save_invest_short_to_long_term_goals_notice_deposit_aspx.md
  - personal_pages_personal_save_invest_short_to_long_term_goals_fixed_deposit_aspx.md
  - source_consumed/fees_poster/FeesandCharges_2026-06-25.pdf
  - source_consumed/fees_poster/Wallet2WalletFAQs25.pdf
source_reference_only:
  - personal_pages_faq_mobileappfaq_aspx.md
  - personal_pages_personal_digital_services_aspx.md
  - personal_pages_banfraud_aspx.md
  - personal_pages_personal_bank_international_banking_services_payment_solution_aspx.md
crawled_at: 2026-11-08
currency_code: NAD
legal_basis: ETA_4_2019
chunk_hint: heading; FAQ Q+A together; tables whole; 300-500 tokens
embed: true
curated: true
curation_status: complete_with_gaps
---
# Operations - Bank Windhoek

BIAN Business Area: **Operations**. Customers hear product names only. BIAN names below are internal routing labels.

This file covers Clearing And Settlement, Operational Services and Accounting Services as far as Bank Windhoek publishes customer-visible behaviour. Nothing here is invented: where the crawl does not publish a value, the section says GAP and routes the customer to the Contact Centre or a branch.

## Rules for this file

- Fee amounts: the Fees and Charges poster dated **25 June 2026** current column is embedded in full under Customer Billing below (verified against the live PDF on bankwindhoek.com.na). When a product page or FAQ shows a different amount for the same item, the poster wins.
- Money surfaces are draft surfaces only. The assistant explains, prepares and renders a draft. The card and PIN step belongs to the app surface and is never collected as chat text. This file gives no instruction to execute or commit a payment.
- Balances, payment history, beneficiaries, providers, meter numbers and penalty amounts are never invented. They come from the customer's own record in the app or are not stated.
- Business and Corporate and Institutional (CIB) payment services are explained here, then handed to the business desk or the CIB relationship manager. They do not unlock a business money action in the consumer app.

Handoff: Contact Centre 061 299 1200 or nearest branch.

## Clearing And Settlement

### Payment Orchestration

Payment Orchestration is how a payment instruction travels from the customer's app or channel to the receiving account. The customer-visible rails published by Bank Windhoek are below.

| Rail | Who uses it | Published behaviour | Surface |
|---|---|---|---|
| Inter-account transfer between own accounts | Personal customers | Fee line in poster section 6 (iBank, Bank Windhoek App) | `surface.transfer_row` |
| Beneficiary and third-party payment | Personal customers | Fee line in poster section 6 (iBank, App, Cellphone Banking) | `surface.pay_confirmation` |
| EasyWallet send money | Personal customers | Send to an MTC cellphone number; fee bands in poster section 6.3 and highlights below | `surface.easywallet_send` |
| Wallet-to-wallet transfer | Personal customers | Instant between EasyWallets; fee below | `surface.easywallet_send` |
| Airtime, prepaid electricity, prepaid water, MTC contract | Personal customers | Bill and prepaid payments; see Customer Billing | `surface.bill_pay`, `surface.prepaid`, `surface.mtc_contract` |
| Enhanced Credit Payments (EnCR) | Personal and business | Same-day clearing when authorised before the cut-off | `surface.pay_confirmation` |
| Fast Pay (near real time credit) | Personal and business | Reflects within 30 minutes, business hours only, extra fee | `surface.instant_payment` |
| Common Monetary Area (CMA) payment via SWIFT | Personal and business | Cut-off, limit and fee rules below | `surface.cross_border` |
| Bulk payments and host-to-host | Business and CIB | Handoff to business desk or CIB RM | `surface.knowledge_answer` |

#### Domestic EFT streams (NamPay)

NamPay is Namibia's Enhanced Electronic Funds Transfer system, introduced by the Payment Association of Namibia with all local banks and payment service providers. It aligns Namibia's payment system with international payment systems and has three payment streams:

- **Enhanced Debit Orders (EnDO):** automated debit order processing with no human intervention.
- **Enhanced Credit Payments (EnCR):** single and bulk credit transfers.
- **Near-Real-Time Credit Payment Transfers (NRTC), known as Fast Pay.**

Saturday cut-off: two pages publish two times for two different instructions. The NamPay page gives 09:00 on Saturday for NamPay payments and Fast Pay (its Fast Pay hours are Saturdays 08:00 to 09:00). The EFT Rules page gives 09:30 on Saturday for an EFT instruction submitted on the action date. For a Fast Pay or NamPay payment use 09:00. For a business or collector EFT instruction under the EFT Rules use 09:30. Both are published figures.

What the customer sees:

- Payments made before 14:00 on weekdays, and on Saturday before 09:00, show on the recipient's account the same day. Payments made after the cut-off times, and on Sunday, reflect on the next business day.
- Fast Pay payments can show on the recipient's account within 30 minutes. Fast Pay runs only in business hours: weekdays 08:00 to 15:30 and Saturdays 08:00 to 09:00. It carries an additional fee.
- Debit orders are honoured only if funds are available in the debtor account at the time the destination bank processes them.
- Statement narratives (transaction descriptions) look different from the older descriptions.
- Debit order collectors are registered with NamPay and identified by a short name.

If a debit order is not honoured for insufficient funds or other account reasons, the collector is notified of the outcome automatically. The customer's account is charged the unsuccessful debit order fee in the Fees and Charges poster, and only that fee shows on the statement. Keep enough funds in the account for every debit order before using money for other purposes.

For collectors and business customers: debit orders should be submitted two business days before the action date. The bank retries unsuccessful debit orders on the morning of the action date and at tracking sessions at 10:00 and 15:00. Same-day credits apply for successful debit orders. EnCR files for salaries and daily EFT payments should be submitted and authorised two days before the action date. Bureau bulk credit files are released only when the source account holds enough funds to cover the full file (on the action date for Same Day files, one business day before for Dated files).

Q: Can I recover a payment sent to the wrong account?
A: Only with the approval of the account owner. If the account owner does not approve, the bank has no authority to recover the funds. Always verify the recipient details before confirming a payment.

Fee note: the NamPay page carries a dated charges table (the page states all clients migrate by 30 June 2021). Several of its amounts differ from the 25 June 2026 poster. This file does not repeat that table. Use poster sections 2.6, 6.1, 12.5 and 12.8 and the highlights below.

#### EFT industry rules (Payment Clearing House of Namibia)

The Bank Windhoek EFT Rules page lists the clearing rules a business or collector agrees to when it submits payment instructions. Customer-visible points:

| Rule area | Published rule |
|---|---|
| Currency | Only Namibia Dollar instructions are cleared |
| Cut-off | Submit on the action date before 14:00 Monday to Friday and before 09:30 on Saturday |
| No processing | Sundays and public holidays |
| Credit ceiling | Credits above N$5 000 000 are not processed |
| Debit ceiling | Debits above N$500 000 are not processed |
| Splitting | A client may not split payments to get around the transaction limit |
| Aggregate limit | Agreed with the bank, cycle of seven calendar days |
| Mandates | Written or voice-recorded authority to debit is required; voice mandates should be confirmed in writing within 21 days; keep mandates for 5 years after the last transaction |
| Unpaid items | An unpaid entry cannot be re-deposited; re-submit with the next submission or recover outside the system |
| Not provided for twice in a row | Remove the instruction unless the payer gives a new commitment |
| Account closed or payment stopped | Do not submit the transaction again |
| Reversals | Debit instructions may not reverse credit instructions passed in error, and credits may not reverse debits passed in error |
| Disputed items | Not mandated or authorised, outside the mandate, mandate cancelled, or previously stopped by stop payment advice |
| File format | The bank issues the file; the client changes content only, never the format |

Handoff: business customers and collectors go to the business desk or branch. The Contact Centre routes the call.

#### Common Monetary Area (CMA) payments

Effective Tuesday, 10 September 2024, payments to and from South Africa and other CMA countries (Namibia, South Africa, Lesotho and Eswatini) are processed through SWIFT.

| Item | Published rule |
|---|---|
| Channel to initiate | Credit payment on Internet Banking using the Beneficiary Payment tab; recurring payments can be loaded for the same amount to the same beneficiary |
| Beneficiary details | Customers may be prompted to update beneficiary details, for example full beneficiary address and reason for payment |
| Cut-off | Weekdays 13:00 |
| No processing | Saturdays, Sundays and public holidays |
| Turnaround | Can take up to two business days or more to reflect on the beneficiary account |
| Limit | CMA payments: N$4,999,999.99. Domestic EFT: N$5,000,000.00 |
| Bank Windhoek charges | Inward N$25.00 and outward N$20.00, VAT inclusive, for payments below N$5m; see poster section 10.3 and 10.4. The beneficiary bank may add charges |
| Reason for payment | Required so the sender and receiver banks can meet Balance of Payments (BOP) reporting to the Bank of Namibia |
| Incoming from CMA | The customer declares the funds before release and may need to complete a Balance of Payments form |
| Debit orders | From 10 September 2024 South African collectors cannot collect from Namibian accounts, and Namibian collectors cannot collect from South African accounts. Collectors ask debtors to pay by credit payment, or register as collectors in the other country under its debit order rules |

The Mobile App FAQ states that payments to participating South African banks are available in the app. The banks it lists are ABSA, FBC Fidelity, FirstRand (FNB, RMB, Wesbank), Nedbank, People Bank, Permanent Bank and Standard Bank. Which banks are live for a given draft comes from configuration, not from this file.

Other SWIFT payments: the Payment Solution product page describes outward and incoming SWIFT at 0.91 percent of value. The poster (sections 10.1 and 10.2) sets the minimum at N$159.77 and the maximum at N$925.00. The product page shows an older minimum of N$125.00. Use the poster. The product page lists contact numbers for outward SWIFT (061 299 1497 or 061 299 1453) and incoming SWIFT (061 299 1455). Product detail lives in `ba_products.md` under Currency Exchange.

Q: Why was my payment to South Africa slower than before?
A: Since 10 September 2024 payments to the Common Monetary Area go through SWIFT with a 13:00 weekday cut-off. They can take up to two business days or more to reflect, and the beneficiary bank can add its own charges.

#### EasyWallet and instant wallet payments

**EasyWallet** is Bank Windhoek's e-money product for sending and receiving money with a mobile device.

Published limits and rules:

| Item | Published value | Source page |
|---|---|---|
| Send from a Bank Windhoek account to an MTC number | Up to N$5,000 per day | Digital services page |
| Receive on an MTC number | Up to N$5,000 per day | Digital services page |
| Maximum wallet balance | N$20,000 | Digital services page |
| Cardless cash withdrawal | At any Bank Windhoek ATM | Digital services page |
| Spend | Airtime and electricity; wallet protected with a PIN through Cellphone Banking (USSD) | Digital services page |
| Who can receive | Anyone with an MTC cellphone number | Digital services page |
| Who can send | A Savings, Cheque or Transactional account linked to Cellphone Banking or the Mobile App | Digital services page |
| Wallet-to-wallet (On-Send) daily limit | N$2,000 per day, multiple transactions allowed, to be reviewed as needs change | Launch announcement |

**EasyWallet On-Send (wallet-to-wallet)** lets a customer send money instantly from one EasyWallet to another, including to people without a bank account. Bank Windhoek announced it as a first in the Namibian banking industry. It is offered through the USSD Cellphone Banking menu: dial the Cellphone Banking code, choose EasyWallet, then Send. No cash-out is needed. At the time of the announcement it was available to MTC mobile users, with TN Mobile customers to follow. A one-time Know Your Customer (KYC) check applies: the customer enters an Identity or Passport Number before the first transaction.

**Mobile App.** Sending with EasyWallet in the Bank Windhoek App needs no beneficiary set up in advance. The App can read the phone book so the customer picks the number directly. Customers can also transfer from EasyWallet to their Bank Windhoek transactional account. If that transfer does not work, the customer visits a branch.

**Business EasyWallet** is part of the Business Internet Banking (iBank) platform. The business transactional account must be linked to iBank. A business sends to a recipient's cellphone number with a maximum of N$5,000 per day per recipient and can pay up to 50 recipients at the same time. Recipient details can be saved. Uses published on the page: operating expenses, wages and supplier payments. Handoff: business desk or branch.

**Positioning.** Bank Windhoek's Head of e-Money describes EasyWallet as a way for individuals, SMEs and informal traders to send and receive money without a bank account, to avoid carrying cash, and to build a transaction history that can support future credit access. That is positioning, not a credit decision rule.

EasyWallet and digital fees (poster 25 June 2026 current column):

| Item | Fee |
|---|---|
| Wallet-to-wallet transfer (poster 6.3.3) | N$6.00 |
| EasyWallet reversal | N$33.75 |
| EasyWallet send N$0–N$500 | N$14.00 |
| EasyWallet send N$501–N$1,000 | N$28.00 |
| EasyWallet send N$1,001–N$1,500 | N$41.50 |
| EasyWallet send N$1,501–N$4,000 | N$41.50 |
| EasyWallet ATM withdrawal | First free, then N$11.00 |
| EasyWallet prepaid electricity | N$1.10 |
| EasyWallet top-ups (max balance N$20,000) | N$2.00 |
| App / iBank beneficiary and 3rd party | N$15.50 |
| App inter-account transfer | N$4.60 |
| iBank inter-account transfer | N$4.50 |
| Near real time transactions | N$30.00 |
| App MTC prepaid / contract / electricity | N$1.10 each |
| Pay2Phone | N$8.50 |

Fee conflict: Wallet2Wallet FAQ PDF states a flat N$4.00 per wallet-to-wallet send. Poster current column lists N$6.00. Quote **N$6.00** as the schedule fee and say the FAQ figure may lag.

Limit resolution: the two figures describe different flows. Both are published and both stand.

| Flow | Daily limit | Source |
|---|---|---|
| Wallet-to-wallet (EasyWallet On-Send) | N$2,000 per day, multiple transactions allowed | Wallet-to-wallet launch announcement |
| Send from a Bank Windhoek account to an MTC number | N$5,000 per day | Digital services page |
| Receive on an MTC number | N$5,000 per day | Digital services page |
| Business EasyWallet send | N$5,000 per day per recipient, up to 50 recipients | Business EasyWallet page |

Q: What is the daily limit for EasyWallet?
A: It depends on the flow. Wallet-to-wallet (On-Send) is N$2,000 per day. Sending from your Bank Windhoek account to an MTC number is N$5,000 per day, and receiving on an MTC number is N$5,000 per day. Quote the figure for the customer's flow and name the other flow. The limit on the customer's own profile comes from the Contact Centre on 061 299 1200.

Q: Can I send EasyWallet money to someone without a bank account?
A: Yes, to a person with an MTC number. The recipient needs no bank account. At the time of the announcement, TN Mobile support was still to come.

Draft rule: the assistant drafts the EasyWallet send surface with the recipient number, amount and the fee band from the poster, then renders the card and PIN step on the app surface. Execution through USSD or an ATM is out of app: give guidance only (`surface.out_of_app_guidance`).

#### Instant payment flag

`surface.instant_payment` prepares a draft only when the instant payment flag is on in configuration. Published customer rails today: Fast Pay (NamPay near real time credit, within 30 minutes, business hours only) and EasyWallet Wallet2Wallet / On-Send. Instant Payments Namibia completed a live pilot including Bank Windhoek (reported June 2026) ahead of phased national rollout — do **not** claim NAMQR or IPN as live in the consumer app until the bank publishes app enablement.

### Payment Rail / Payment Settlement (customer-visible)

- Domestic EFT settles on the cut-off rules above.
- Fast Pay credits reflect within 30 minutes during business hours.
- Merchant card settlement: Bank Windhoek publishes settlement within the next business day from when the device has banked, for standard POS solutions. Integrated POS clears customer purchases immediately at the register system and publishes fewer reconciliation errors and enhanced reporting. Handoff: business desk.
- A payment sent after cut-off is not lost. It reflects on the next business day.

### Payment Confirmation

Payment Confirmation is the customer's proof that a payment was instructed and what became of it. Published behaviour in the Bank Windhoek App FAQ:

- **Proof of payment (POP) within 30 days:** open the account, open the transaction in the transaction history, tap Send Proof of Payment, capture the email address and confirm.
- **POP older than 30 days:** open the menu, choose Beneficiaries, select the beneficiary paid, choose View Payment history, select the payment, capture the email address and send.
- **Payment history with status:** under Beneficiaries, select the beneficiary and tap View Payment history to list past payments with their status.
- **Unsuccessful debit order:** the statement shows only the unsuccessful debit order fee.
- **Stamped confirmation letter:** a separate service. It is covered by Document Services in the Channels file; the app resend is free while the letter is valid.

Surface: `surface.proof_of_payment` reads the customer's own history and drafts a dispatch request to the customer's email. It never states payment history that the customer's record does not show.

Q: How do I get proof of payment for a payment I made last week?
A: In the Bank Windhoek App, open the account, tap the transaction in the transaction history, tap Send Proof of Payment and capture your email address. For payments older than 30 days, use Beneficiaries, then View Payment history for that beneficiary.

### Card Clearing / Card Financial Settlement / Card eCommerce Gateway

Customer-visible card clearing facts published by Bank Windhoek:

- Visa Debit Card purchase N$5.75; international purchase N$5.75 + 2.2%; CashBack N$5.60; other-bank ATM balance enquiry N$1.60 (poster current column).
- Declined ATM, POS and online purchases carry no fee.
- E-Commerce for businesses: card payments use 3D Secure verified by Visa through the partner Adumo Online. The service follows PCI DSS. Integration options published: Enterprise (API), Virtual (hosted payment page) and Payment Link (payment request by email link). Fraud checks listed: BIN, Luhn, CVV, 3DS and AVS, plus velocity, IP and blacklist checks. Only websites that meet card scheme requirements, such as the Visa Internet Merchant requirements, can use it. Handoff: business desk.
- Daily ATM and POS limits for a debit card are card-specific. See `ba_products.md` under Card Transaction Capture.

### Cheque Processing / Order Allocation / Transaction Engine / Counterparty / Correspondent Directory

GAP: no customer-visible Bank Windhoek page in the crawl describes cheque clearing, order allocation or correspondent banking. Do not answer from general knowledge. Route to the Contact Centre or a branch.

## Operational Services

### Customer Billing

Fees below are the **current column** of the Fees and Charges poster dated **25 June 2026** (live PDF verified Nov 2026). Individual clients only. Account, card, loan and guarantee lines also appear in `ba_products.md`. Channel access fees also appear in `ba_channels.md`.

#### Digital offerings (section 6)

| Channel / item | Fee |
|---|---|
| iBank individual monthly subscription | Free |
| iBank corporate monthly subscription | N$211.50 |
| iBank Non-Profit Organisation monthly | N$171.00 |
| iBank beneficiary and 3rd party payments | N$15.50 |
| iBank EasyWallet send N$0–N$500 / N$501–N$1,000 / N$1,001–N$1,500 / N$1,501–N$4,000 | N$14.00 / N$28.00 / N$41.50 / N$41.50 |
| iBank inter-account transfer | N$4.50 |
| Near real time transactions | N$30.00 |
| App monthly subscription | Free |
| App beneficiary and 3rd party | N$15.50 |
| App inter-account transfer | N$4.60 |
| App MTC prepaid / MTC contract / prepaid electricity | N$1.10 each |
| App EasyWallet send (same bands as iBank) | N$14.00 / N$28.00 / N$41.50 / N$41.50 |
| Pay2Phone | N$8.50 |
| EasyWallet ATM withdrawal | First free, then N$11.00 |
| EasyWallet send (same bands) | N$14.00 / N$28.00 / N$41.50 / N$41.50 |
| EasyWallet wallet-to-wallet | N$6.00 (FAQ N$4.00 lags — use N$6.00) |
| EasyWallet reversal | N$33.75 |
| EasyWallet prepaid electricity / top-ups | N$1.10 / N$2.00 |
| Cellphone Banking beneficiary / mobile-to-mobile / mobile-to-account | N$6.70 each |
| Cellphone Banking top-ups | N$1.75 |
| Cellphone Banking balance / mini statement | Free |
| Cellphone Banking prepaid electricity | N$1.10 |
| Cellphone Banking EasyWallet send (same bands) | N$14.00 / N$28.00 / N$41.50 / N$41.50 |

#### Payments, SWIFT, penalties (operations-facing)

| Item | Fee |
|---|---|
| Debit order internal or external | 1.50% (min N$2.00, max N$200.00) |
| Stop payments (per payment) | N$161.50 |
| Stop order / stop order setup | N$42.00 / Free |
| Incoming or outward SWIFT | 0.91% (min N$159.77, max N$925.00) |
| CMA outward / inward (to N$5m bands) | N$20.00 / N$25.00 |
| EFT unpaid | N$15.00 |
| Declined ATM / POS / online | Free |
| Card / PIN / token replacement | N$262.00 / N$23.50 / N$1,030.00 |
| iBank recall | N$331.50 |
| Failed/reversed debit order external | 1.50% (min N$2.00, max N$200.00) |

Rules:

- Poster applies to individual clients. Business and corporate clients contact a branch or business desk.
- Where the poster and another page disagree, use the poster. Known differences are listed in GAPs.
- Bill pay, prepaid and MTC contract drafts show the fee line for the channel used. They do not invent providers, meters or targets.
- App supports once-off beneficiary or third-party payments, prepaid electricity, airtime (MTC or TN Mobile), prepaid water by meter. Cellphone Banking supports DStv / GoTV / DStv Box Office, prepaid electricity, airtime and MTC Contract payments.

Q: What does it cost to top up airtime?
A: App or iBank MTC prepaid top-up is N$1.10. Cellphone Banking top-ups are N$1.75. Network session fees may also apply on USSD.

### Term Deposit Framework Agreement

#### Notice Deposit

Bank Windhoek's Notice Deposit Account suits a customer who does not want to tie up an investment for long.

Published features and behaviour:

| Item | Published value |
|---|---|
| Notice periods | 7, 14, 21, 32, 60 or 88 days, agreed in advance |
| Maximum deposit | None |
| Multiple deposits | Allowed |
| Return | The more you save, the higher the return |
| Interest | Calculated on a daily balance, capitalised or transferred monthly |
| Fees | No administration fees. The only fee is an early redemption penalty if funds are required before the notice period ends |
| After the notice period | No penalty fees on withdrawals after the minimum investment period |
| Security | Can serve as security for loans |
| Minimum opening deposit | N$500.00 |
| Opening (nearest branch) | Namibian identity document or valid passport; proof of residence not older than three months (for example a municipal account) |

GAP: the early redemption penalty amount, the interest rate and the rate tiers are not published on the page. The penalty is never estimated. Route the customer to the nearest branch or Contact Centre 061 299 1200.

**Give notice in the Bank Windhoek App** (Manage Notices):

1. Select the account.
2. Tap Account Settings.
3. Select Manage Notices at the bottom of the screen.
4. Select Give Notice.
5. Capture the To account, the withdrawal date, partial or full withdrawal, and the amount.
6. Confirm the details.
7. View the pending notice on the Manage Notices screen to see the remaining days before payout.

The Mobile App service list also names Give Notice / Early Redemption for deposits or loans. The draft surface is `surface.notice_form`: the assistant prepares the To account, date, partial or full, and amount for the customer to confirm in the app. It shows no penalty figure unless the customer's own notice record shows one.

Q: How do I withdraw from my 32-day notice investment?
A: Give notice in the Bank Windhoek App under Manage Notices. Choose the account to pay into, the withdrawal date, partial or full and the amount, then confirm. Your pending notice shows the days left before payout. Withdrawing before the notice period ends attracts an early redemption penalty, and the penalty amount is not published here. Ask a branch for it.

#### Fixed Deposit

Medium to long-term fixed-term investment.

| Item | Published value |
|---|---|
| Term | 4 to 60 months at a fixed rate for the term |
| Deposits and withdrawals during the term | No additional deposits or withdrawals over the period of the investment |
| Interest | Daily balance; transfer to the transaction or savings account, or capitalise to the investment monthly |
| Customers 55 and older | Additional 0.5 percent on a 6-month Fixed Deposit and 1 percent on 12 months or longer |
| Security | Can be security or a guarantee on credit facilities |
| Fees | No administration fees; no penalty fees when withdrawing after the minimum investment period |
| Minimum | N$500.00 lump sum |
| Opening | Namibian identity document or valid passport; proof of residence not older than 6 months |

GAP: interest rates by term and any early redemption terms for a Fixed Deposit are not published on the page. Do not estimate. Route to branch.

#### Other deposit types (pointers only)

The Notice and Fixed Deposit pages list the other savings and investment options: Call Deposit, SureSave (save an amount monthly, funds withdrawn only after the contracted term), GroupSave, Prime Linked Fixed Deposit, SpecialSavings and Savings Purse. Product detail for these is in `ba_products.md` under Deposits. Business and CIB term products (fixed deposit, call deposit, negotiable certificate of deposit, treasury bills) are explained under Products and handed to the business desk or CIB relationship manager.

### Issued Device Administration / Tracking

- A Mobile App profile can be loaded on up to 5 devices. A device can be linked to only two profiles. Branch support links more profiles to one device.
- A new device login prompts the customer to validate a card and PIN.
- If a linked device is stolen or lost, call the Contact Centre on 061 299 1200 at once to de-link the device. The assistant explains and routes. It does not de-link a device.
- Card replacement N$262.00; PIN replacement N$23.50 (poster current column).

### Disbursement / Open Item / Delinquent / Collections / Rewards / Product Combination / Card Transaction Switch / Internal Bank Account

P1 and P2. Loan disbursement and collections product facts belong in `ba_products.md` and `ba_finance_and_risk_management.md`. GAP: no operations-level page for these in this pass.

## Accounting Services

### Customer Position / Position Keeping

Customer Position is the balance and transaction view of the customer's own accounts.

- Balances come only from the customer's own account data on `surface.balance_card`. The assistant never invents, estimates or infers a balance, and never reads another customer's account.
- The Mobile App publishes 24/7 access to check balance, view transaction history and monitor account activity. Cellphone Banking publishes balance enquiries and mini statements.
- Fee highlights: balance enquiry at a Bank Windhoek ATM is free; at another bank's ATM N$1.60; mini-statement own ATM N$6.10; provisional statement branch N$36.00; e-statement Free.
- Statements: end-of-month electronic statements are free. If no statements are listed in the app, the customer visits a branch to sign up. In the app: select the account, tap Statement, choose the statement, then download or email it.
- Notice deposit pending notices show remaining days on the Manage Notices screen (see Term Deposit Framework Agreement).

Q: What is my balance?
A: The assistant reads it from your account on the balance card. If the card shows no data, the assistant says so and sends you to the App, Cellphone Banking or a branch. It does not guess a figure.

### Fraud Evaluation / Fraud Diagnosis

Fraud pointers published by Bank Windhoek (BAN Fraud Warning). The assistant explains and routes. It does not diagnose a specific transaction.

**Vishing.** A fraudster phones a victim and pretends to be a bank official, using urgency and social engineering to get the customer to confirm identity and disclose confidential information. Fraudsters target people over 60 most often, mostly through landlines, but this can vary. Common pretexts: fraudulent card transactions that "can be stopped" if the customer cooperates, software upgrades required or the account will be blocked, or a police officer who says a person was arrested for card fraud and needs card and account numbers verified.

**What happens next.** Once trust is gained, the customer is asked for the username and password for digital banking. With that information the fraudster can register the victim for other digital services such as banking apps and EasyWallet and withdraw money at an ATM at once. The page states funds are rarely recovered when the customer willingly shared the information, and the bank is not liable for losses in that way.

**How to protect yourself (published).**

- Never reveal personal or account information by phone, email or internet unless the party is known and reputable.
- Bank Windhoek will never ask you to confirm your personal information over the phone.
- If you receive a transaction notification for a transaction you did not do, call the bank and stop all transactions. Acting swiftly may recover the money.
- Do not keep high transaction limits.

**Related published controls.**

- AlertMe is a free SMS notification service for transactions from and to a Bank Windhoek Debit Card, including cash withdrawals, purchases, PIN transactions, transfers, balance enquiries and failed transactions. It is available for Debit or Credit Card holders. Opting in is done at a branch or through the 24/7 Contact Centre, not in chat.
- Mobile App payments and beneficiary changes require card selection and card PIN verification, which protects against someone who has taken the phone.
- Biometric login uses the biometrics stored on the phone; do not give others biometric access to the phone.
- Internet Banking publishes facial recognition, dual authorisation and recorded transactions.
- Business E-Commerce carries the fraud checks listed under Card eCommerce Gateway.

Handoff for fraud: Contact Centre 061 299 1200 immediately. Branch for device de-link and card actions.

Q: I got an SMS for a payment I did not make. What do I do?
A: Call the Contact Centre on 061 299 1200 right away and ask to stop all transactions. Acting fast may recover the money. Do not share your username, password, PIN or one-time pin with anyone, including a caller who says they are from the bank.

### Account Reconciliation / Financial Accounting / Tax / Commissions / Statements / Rewards Points

P1 and not published for customers beyond statements. See Customer Position for statements. Tax certificates and commissions: GAP, route to branch.

## Draft surface summary

| Surface | Assistant may | Assistant must not |
|---|---|---|
| `surface.balance_card` | Read the customer's own balance | Invent a balance |
| `surface.transfer_row`, `surface.pay_confirmation` | Draft and render | Commit money; invent beneficiaries |
| `surface.easywallet_send` | Draft send with recipient, amount and poster fee band | Execute USSD or ATM; invent fees or limits |
| `surface.instant_payment` | Prepare only when the flag is on | Claim an instant rail is live when the flag is off |
| `surface.bill_pay`, `surface.prepaid`, `surface.mtc_contract` | Draft with poster fee line | Invent providers, meters or targets |
| `surface.notice_form` | Draft the notice for confirmation | Invent a penalty |
| `surface.proof_of_payment` | Read own history and draft a dispatch request | Invent history |
| `surface.cross_border` | Draft with the CMA fields (beneficiary address, reason for payment) | Claim banks that are not in configuration |
| `surface.out_of_app_guidance` | Explain ATM, USSD and branch steps | Execute ATM or USSD actions |

## GAPs

1. EasyWallet daily limits — **closed as dual-publish**. Quote by flow: On-Send / Wallet2Wallet N$2,000 per day (FAQ + launch); account-to-MTC send/receive N$5,000 per day; Business EasyWallet N$5,000 per recipient per day. Poster send bands end at N$4,000 per transaction.
2. TN Mobile for Wallet2Wallet — **closed as not live**. FAQ: MTC only; TN number returns invalid until announced.
3. Saturday cut-off — **closed as dual-publish**. NamPay / Fast Pay: before 09:00 Saturday. EFT Rules (business/collector instruction on action date): before 09:30 Saturday. Quote the rail the customer is using.
4. NamPay page charges differ from the 25 June 2026 poster. Poster used.
5. Payment Solution page minimum SWIFT N$125.00 against poster N$159.77. Poster used for individuals.
5a. Wallet2Wallet FAQ fee N$4.00 against poster wallet-to-wallet N$6.00. Poster used.
6. Early redemption penalty amounts and interest rates for Notice Deposit and Fixed Deposit are not published.
7. Instant rails in the consumer app: Fast Pay + EasyWallet Wallet2Wallet published. IPN/NAMQR national scheme — pilot only; flag-driven for any further app rail.
8. No customer-visible cheque processing, correspondent directory, collections or disbursement operations page.
9. Merchant settlement timing is stated for standard POS only; nothing is published for EasyPOS or E-Commerce settlement.
10. Mobile App FAQ / personal digital services: Channels file is source of record. BAN Fraud Warning: Finance And Risk file is source of record.
11. Payment Solution product pages consumed into `ba_products.md` (business/CIB international payments).

## Example questions

1. What are the cut-off times for an EFT payment?
2. How fast is Fast Pay and when does it run?
3. Why was a debit order unsuccessful and what appears on my statement?
4. How do I send money to someone without a bank account?
5. What is the fee to send N$800 by EasyWallet?
6. How do I resend proof of payment for an older payment?
7. How do I give notice on my notice deposit, and what is the penalty for early withdrawal?
8. What changed for payments to South Africa in September 2024?
9. How do I spot a vishing call?
10. My phone was stolen. What do I do?
