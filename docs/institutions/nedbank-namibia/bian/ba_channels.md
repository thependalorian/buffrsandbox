---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: ned_bian_ba_channels
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: Cross Channel; Channel Specific; Servicing
institution: Nedbank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from Nedbank Namibia channel and pricing sources under source_consumed. Not a CBS. Not licensed advice.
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

# Channels — Nedbank Namibia

BIAN Business Area: Channels. Facts below are taken from product guide, Basic Banking Fees, Banking Fees 2025, and MobiMoney client guide under source_consumed. Never collect passwords or OTP in assistant chat.

## Channel handoff summary

| Need | Channel |
|---|---|
| Personal online | Nedbank Namibia Personal Online (bank portal) |
| Corporate online | Corporate Online (bank portal) |
| App | Money App / Nedbank Money |
| USSD cellphone banking | *140*001# |
| MobiMoney wallet | *140*002# |
| Cash with groceries | CashOut |
| Call centre | +264 81 959 2222 |
| Sandbox open banking | `/ais` `/pis` `/cof` `/cop` · institution_code=NED |

## Cross Channel

### Party Authentication

Customers authenticate on Personal Online, Corporate Online, Money App, or USSD. Sandbox open-banking consent is Buffr Sandbox consent — separate from Nedbank login. Do not ask for PIN, password, OTP, or ID document images in chat.

### Channel Availability

Published self-service surfaces named in marketing and guides: Money App, Online Banking, Cellphone Banking (USSD), MobiMoney wallet, ATM, branch, CashOut, PayToday (with cheque card). Hours for branch and ATM networks: Documented-gap beyond "24/7" digital framing — use call centre for live branch hours.

## Digital banking

| Channel | Published facts |
|---|---|
| Money App | Secure banking app; beneficiary payments; own-account transfers; third-party payments (examples DStv, GOtv); electricity; airtime; freeze/unfreeze cards (Silver product page) |
| Online Banking | Internet connection required; package subscription and payment fees in Products |
| Cellphone Banking (USSD) | Dial *140*001#; no app / no data framing on digital channels page; Entersekt authentication called out on mobile banking page extract |
| MobiMoney | Separate wallet USSD *140*002# — see below |

Guide package tables list Online Banking and USSD fee cells per product — quote Products, not a generic free/paid claim, when the customer names a package.

## Mobile banking (USSD *140*001#)

Published capabilities on the mobile banking extract:

- View balances
- Transfer funds between accounts
- Make once-off payments
- Set up, maintain and pay beneficiaries
- Change PIN
- Obtain additional information

Security notes from that extract:

- Nedbank Namibia mobile banking secured by Entersekt for sensitive-transaction authentication.
- Protect profile number, PIN and password; Nedbank will not be liable where PIN was given to another person.
- System does not save transaction, profile number or PIN on the phone in the framing given.
- Session may time out on interrupt or inactivity; automatic logout.

Basic Banking Fees: Cellphone Banking subscription Free; beneficiary payment N$4.70; interaccount transfer Free; prepaid electricity Free; prepaid airtime N$2.20 — for Basic. Other packages: see Products USSD rows.

SMS Banking framing on the extract: dial *140*001# and follow menu prompts; subscription and transaction fees described as free of bank subscription/transaction fees with network time charged by the service provider — still verify against the customer's package fee table before quoting a payment fee as free.

## MobiMoney (*140*002#)

| Topic | Published fact |
|---|---|
| What it is | Wallet-based account; cellphone number is the MobiMoney number |
| Who can open | ID/passport within Namibia + cellphone; no Nedbank bank account required |
| Registration | Dial *140*002#; name, surname, ID/passport; create 5-digit PIN; confirmation SMS |
| Fees | No registration fee; no monthly management fee; no minimum balance |
| ATM cash | USSD “Withdraw at Nedbank ATM” → OTP → Nedbank ATM Cardless → MobiMoney Withdrawal |
| Daily limits | Deposit N$5,000; balance N$5,000; cash withdrawal N$5,000 |
| Transfers | Nedbank account ↔ wallet Free; local cellphone numbers only (no international cellphone transfer) |
| Buy | Electricity Free; water N$2.30; airtime and data N$13.00; bill payments Free |
| Receive deposit | N$0.00 |
| Send Money bands | Same NAD bands as Banking Fees Send Money (see Products) |
| ATM fee conflict | Guide prints first monthly withdrawal free thereafter N$11.99 under Send Money to ATM / Wallet, and also ATM withdrawal from Wallet Free — quote both; do not assume |
| Dormancy | Unused 6 months may get dormancy status |
| Recurring transfers | Not available (guide: keep costs low) |
| Help | +264 81 959 2222; lost phone / number change: contact centre |

Sandbox does not clear live MobiMoney.

## CashOut and PayToday

| Surface | Published fact |
|---|---|
| CashOut | Cash with grocery purchase; fee N$5 on Basic and on product-guide package columns that list CashOut |
| PayToday | Send money to contacts / pay businesses with mobile phone; listed with Gold Cheque Card on Silver product page |

Merchant lists and live CashOut store coverage: Documented-gap beyond marketing examples — branch or call centre.

## ATM and branch

| Surface | Fee authority |
|---|---|
| Nedbank ATM cash | Package table in Products (Basic: 3 free then N$3 per N$100; Senior: Free; bundles as listed) |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500 (max N$35) across guide columns |
| Branch cash withdrawal | N$88 + N$3 per N$100 on guide columns |
| Cardless MobiMoney | Nedbank ATM only per client guide |

Find-a-branch / ATM locator: bank site / call centre. Sandbox does not host the locator.

## Contact centre

| Item | Value |
|---|---|
| General enquiries | +264 81 959 2222 |
| MobiMoney / service | serviceplus@nedbank.com.na (client guide) |
| Framing | Customer Call Centre described as virtual branch / bank-from-home on product pages |

Sandbox does not open tickets on Nedbank systems. Capture the issue summary and direct the customer to the published number.

## Open banking (Buffr Sandbox)

| Item | Value |
|---|---|
| institution_code | NED |
| Surfaces | AIS, PIS, COF, COP as implemented in sandbox |
| Fidelity | Seeded synthetic ASPSP — not live Nedbank Online Banking |

## Example questions

- What USSD code is Cellphone Banking?
- What USSD code is MobiMoney?
- Does MobiMoney need a Nedbank current account?
- CashOut fee on Basic / Gold Bundle?
- Who do I call if my phone with MobiMoney is stolen?
- Are Online Banking fees free on Gold Bundle?
- Does sandbox host Nedbank Personal Online login?

## Seeded vs Documented-gap

Seeded: synthetic NED open-banking rails; fee quotes from published tables. Documented-gap: live app download hosting, live USSD/MobiMoney, full ATM/branch locator data, Entersekt enrolment steps beyond the published summary, merchant CashOut coverage lists.

## Channel fee tables (embedded from Transactional Product Guide 2025/26)

Self-contained channel quotes — same cells as Products. Effective with Banking Fees / Basic notes: 3 March 2025 to 1 March 2026; VAT included unless indicated otherwise.

### Bundle / Senior channel fees

| Item | Gold Bundle | Young Professional | Platinum Bundle | Senior |
|---|---|---|---|---|
| Monthly service fee | N$172.99 | N$227 | N$452 | N$75 |
| Nedbank ATM cash | N$3 per N$100 | 2 free then N$3 per N$100 | 2 free then N$3 per N$100 | Free |
| Non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) | Same | Same | Same |
| Branch cash | N$88 + N$3 per N$100 | Same | Same | Same |
| International ATM cash | N$66 + N$3 per N$100 | Same | Same | Same |
| CashOut | N$5 | N$5 | N$5 | N$5 |
| Local POS | Free | Free | Free | Free |
| International POS | Free | Free | Free | N$5.50 + N$3 per N$100 |
| Online Banking subscription | Free | Free | Free | Free |
| Online Banking Nedbank / non-Nedbank payments | Free / Free | Free / Free | Free / Free | Free / Free |
| Money app beneficiary / transfer / airtime / electricity | Free | Free | Free | Free |
| USSD beneficiary / transfer / airtime / electricity | Free | Free | Free | Free |

### Basic / Silver / Youth / Student channel fees

| Item | Basic | Silver PAYU | Youth | Student |
|---|---|---|---|---|
| Monthly service fee | N$0 | N$20 | N$0 | N$10.99 |
| Nedbank ATM cash | 3 free then N$3 per N$100 | N$3.50 per N$100 (min N$9; max N$90) | N$3 per N$100 | N$3 per N$100 |
| Local POS | N$6 | N$6.80 | Free | Free |
| International POS | N$5.50 + N$3 per N$100 | Same | Same | Same |
| Internal / external debit order | N$17 / N$32 | N$17 / N$32 | N$17 / N$32 | N$17 / N$32 |
| Online Banking subscription | Free | N$32.50 | N$32.50 | Documented-gap (blank cell) |
| Online Banking Nedbank payment | Free | N$15 | N$15 | Documented-gap (blank cell) |
| Online Banking non-Nedbank payment | N$15 | N$15 | N$15 | Free |
| Money app beneficiary | N$13.50 | N$4.70 | N$13.50 | N$13.50 |
| Money app airtime | N$2.20 | N$2.20 | N$2.20 | Free |
| USSD beneficiary | N$4.70 | N$4.70 | N$4.70 | Free |
| USSD airtime | N$2.20 | N$2.20 | N$2.20 | Free |
| CashOut | N$5 | N$5 | N$5 | N$5 |

### PAYU / Diamond channel fees

| Item | Gold PAYU | Platinum PAYU | Diamond Savings |
|---|---|---|---|
| Monthly service fee | N$82 | N$94 | N$30 |
| Nedbank ATM cash | N$3 per N$100 | N$3 per N$100 | N$3 per N$100 |
| Local POS | N$11.50 | N$11.50 | N$11.50 |
| Online Banking subscription | N$62.50 | N$62.50 | N$62.50 |
| Online Banking payments | N$15 | N$15 | N$15 |
| Money app beneficiary | N$13.50 | N$13.50 | N$13.50 |
| USSD beneficiary | N$4.70 | N$4.70 | N$4.70 |
| CashOut | N$5 | N$5 | N$5 |

### Basic Banking Fees — card and USSD reprint (Basic account)

| Item | Fee |
|---|---|
| First ATM card / replacement | Free / N$202 |
| Ministatement Nedbank / other ATM | Free / Free |
| Balance enquiry local / international | Free / N$6 |
| International declines ATM and POS | N$6 |
| Insufficient funds local ATM and POS | Free |
| International card purchases | N$5.50 + N$3 per N$100 |
| Debit card purchases local | N$6 |
| SMS and email notifications | Free |
| Cellphone Banking subscription | Free |
| USSD beneficiary / interaccount / electricity / airtime | N$4.70 / Free / Free / N$2.20 |

### Send Money bands (channel quote)

| Amount | Fee |
|---|---|
| N$0–N$500 | N$12.50 |
| N$501–N$1,000 | N$24 |
| N$1,001–N$1,500 | N$32 |
| N$1,501–N$4,000 | N$37.50 |
| N$4,001–N$5,000 | N$38.50 |

### MobiMoney beat-by-beat (channels)

Registration: dial *140*002# → name, surname, ID/passport → 5-digit PIN → confirmation SMS.

Cardless ATM: USSD login → Withdraw at Nedbank ATM → OTP → ATM Cardless → MobiMoney Withdrawal → cellphone → OTP → amount → confirm twice → take cash.

Buy airtime/electricity: USSD login → Buy → amount and cellphone or meter → confirm.

Pay bills: USSD login → Pay Bills → details or loaded option → amount → confirm.

Send from Nedbank account (Money App / Online Banking): Transact → Payment → Payment to mobile; or Transact → Transfer → MobiMoney account.

### Call centre services named on product pages

Published virtual-branch framing lists: opening of accounts; query resolution; authenticated electronic statements; loan and investment applications; Notice Account withdrawal requests; switching salary account; switching debit orders; freeze or unfreeze stolen cards; ordering new cards. Sandbox cannot perform these live actions — direct to +264 81 959 2222.

### GAP list

- Full ATM / branch locator dataset with hours
- Entersekt enrolment screens beyond published summary
- CashOut merchant coverage list
- Live Personal Online / Money App hosting

## Channel worked examples

| Question | Answer |
|---|---|
| Cellphone Banking USSD | *140*001# |
| MobiMoney USSD | *140*002# |
| Gold Bundle Online Banking subscription | Free |
| Silver Online Banking subscription | N$32.50 |
| Basic USSD beneficiary | N$4.70 |
| Gold Bundle USSD beneficiary | Free |
| CashOut | N$5 |
| Send Money N$900 | N$24 |
| MobiMoney daily cash limit | N$5,000 |
| Lost phone | +264 81 959 2222 |

## Authentication refuse list (channels)

Never collect PIN, password, OTP, CVV, full card number, or ID document images in chat. MobiMoney OTP belongs on the customer phone and Nedbank ATM only. Entersekt prompts belong on Nedbank channels only.

## Package channel subscription board (second reprint)

| Package | Online Banking sub | Money app beneficiary | USSD beneficiary | CashOut |
|---|---|---|---|---|
| Basic | Free | N$13.50 | N$4.70 | N$5 |
| Silver PAYU | N$32.50 | N$4.70 | N$4.70 | N$5 |
| Gold Bundle | Free | Free | Free | N$5 |
| Young Professional | Free | Free | Free | N$5 |
| Platinum Bundle | Free | Free | Free | N$5 |
| Senior | Free | Free | Free | N$5 |
| Youth | N$32.50 | N$13.50 | N$4.70 | N$5 |
| Student | Documented-gap blank | N$13.50 | Free | N$5 |
| Gold PAYU | N$62.50 | N$13.50 | N$4.70 | N$5 |
| Platinum PAYU | N$62.50 | N$13.50 | N$4.70 | N$5 |
| Diamond Savings | N$62.50 | N$13.50 | N$4.70 | N$5 |

## MobiMoney limits reprint

Daily deposit N$5,000. Daily balance N$5,000. Daily cash withdrawal N$5,000. Local cellphone transfers only. No recurring transfers. Dormancy after 6 months unused.

## Send Money channel board

| Amount | Fee |
|---|---|
| N$0–N$500 | N$12.50 |
| N$501–N$1,000 | N$24 |
| N$1,001–N$1,500 | N$32 |
| N$1,501–N$4,000 | N$37.50 |
| N$4,001–N$5,000 | N$38.50 |

MobiMoney wallet fees also publish electricity Free; water N$2.30; airtime and data N$13.00; bill payments Free; receive deposit N$0.00; Nedbank account ↔ wallet Free.

Cellphone Banking USSD is *140*001#. MobiMoney USSD is *140*002#. Do not swap them. Call centre +264 81 959 2222 owns live lockouts and lost-phone deactivation. CashOut fee on guide columns is N$5.

## Online Banking subscription cue

Online Banking subscription on Basic / Youth / Silver PAYU style columns is N$32.50 where listed. Gold / Young Professional / Platinum / Senior bundles publish free Online Banking subscription. PAYU and Diamond Savings Online Banking subscription is N$62.50 on the guide columns that list it.
