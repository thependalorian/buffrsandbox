---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: fnb_bian_ba_operations
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Operations
bian_service_domain: Payment Order; Clearing; Customer Billing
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


# Operations — FNB Namibia

## Rules for this file

- Payment execution in Buffr Sandbox uses shared rails only (below). Do not claim live Namclear or IPS connectivity for real FNB.
- Customer Billing fee lines are copied from July 2025 pricing guides.
- eWallet operational limits and fees are published; sandbox does not host eWallet balances.

## Clearing And Settlement (Buffr Sandbox rails)

| Stream | Surface |
|---|---|
| On-us | `/bank/:institution/payments` with `institution_code=FNB` |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` |
| INSTANT | `/pis` → `/ips` → `/niss` |
| CoF | `/cof/confirmations` |
| CoP | `/cop/verifications` |

Bank-published payment facts (not sandbox FMI): Instant Pay N$30.00; electronic transfers N$2.00 on digital channels; electronic payment recall N$250.00; NamPay successful collection N$20.00; delayed successful N$30.00; delayed unsuccessful N$150.00; CMA inward/outward fee bands under N$1m N$25.00, N$1m–N$5m N$35.00, above N$5m N$150.00 (personal standard table).

## Operational Services

### Payment Order Initiation

Channels: FNB App, Online Banking, Cellphone Banking, ATM, branch consultant. Geo Payments and other-bank payments called out in retail guide. Beneficiary notifications: email N$1.35 (scheduled payment notification band).

### eWallet Send Money operations

- Daily limit: send up to N$5,000 per day per channel
- Wallet capacity: up to N$5,000
- Reversal: N$25.00
- Business online banking bulk eWallet send: N$8.34 per transaction (eWallet page); business guide also lists eWallet bulk send N$9.70 in a commercial module table — dual-publish; state both figures and audience
- ATM eWallet cash withdrawals: first free, thereafter N$14.00 per withdrawal
- POS/CashPlus eWallet withdrawal: Free

eWallet Bulk Payments (business): pays single or multiple eWallets from an Online Banking Enterprise account for business, corporate and commercial customers; up to N$5,000 per recipient; the number of recipients is limited only by the online banking daily payment limit; funds are instant; each recipient receives an SMS and withdraws cash at once or buys prepaid airtime, data or electricity by dialling *140*392#. Multiple payments use a .csv import and a submit, authorise and accept sequence; a single payment uses the once-off option. The same page also lists a per-transaction price of N$9.00 (a third figure beside N$8.34 and N$9.70), N$1.10 for prepaid airtime, free prepaid electricity, one free recipient cash withdrawal per payment received and N$5 after that, a maximum eWallet balance of N$5,000, and a limits table showing N$2,000 against the bulk payment line while its text says N$5,000 per recipient. State the conflict; do not pick one figure.

### Dual-publish — eWallet bulk send fee (three published figures: N$8.34, N$9.00, N$9.70)

eWallet product page: N$8.34 per business online banking bulk send. Business Pricing Guide commercial table: N$9.70. Prefer the guide matching the product context; do not silently pick one.

### CashPlus / Cash@Till / ADT

CashPlus withdrawal bands and Cash@Till cashback fees live in ba_products. Business cash deposit at ADT N$8.50 + 1.25%; CashPlus deposit free when annual credits ≤ N$1.3m.

## Customer Billing

### Personal billing highlights (July 2025)

| Theme | Published fact |
|---|---|
| CardWise monthly | Free |
| BankWise PAYU monthly | N$19.00 |
| DigiPlus monthly | Free |
| Gold Credit Card monthly | N$48.00 (linked N$18.50) |
| Platinum Credit Card monthly | N$95.00 (linked N$18.50) |
| PIN replacement | N$50.70 |
| Account confirmation letter (standard) | N$50.00 (DigiPlus Free) |
| Card replacement | N$174.00 |
| Instant Pay | N$30.00 |
| Prepaid electricity digital | Free |
| Prepaid airtime digital | N$2.60 (DigiPlus N$2.10) |

### Business billing highlights (July 2025)

| Theme | Published fact |
|---|---|
| Gold Business monthly | N$74.00 |
| Platinum Business monthly | N$136.00 |
| Enterprise Business monthly | N$159.00 |
| External debit order | N$32.45 |
| Internal debit order | Free |
| App payments | N$5.00 |
| Commercial credit card monthly | N$49.00 |
| Card replacement | N$174.00 |

SFPO: fixed monthly fee for a bundled number of transactions (guide narrative). Example SFPO-style free bundles in extract: first 15 or 30 electronic transactions free; first 3 or 8 ATM withdrawals free; ATM deposits free up to N$10,000 or N$25,000; unlimited free prepaid purchases on digital channels — quote the matching SFPO column when the full SFPO table is present; the extract retains partial columns.

## GAPs

- Real-time FNB payment orchestration and holds: Documented-gap.
- Notice / fixed deposit break penalties: not fully extracted.
- Card dispute SLA clocks: not in pricing guides.

## Example questions

- What is Instant Pay fee?
- eWallet daily send limit?
- Electronic payment recall fee?
- Gold Business monthly fee?
- NamPay successful collection fee?
- DigiPlus account confirmation letter fee vs standard?

## Payment rails narrative (sandbox + published)

Buffr Sandbox maps FNB synthetic accounts to shared payment surfaces. On-us stays inside `/bank/FNB/...`. Clearing labels EnCR / EnDo / INSTANT are sandbox orchestration names aligned to Namibia OB teaching rails — not a claim that FNB’s production clearers are connected.

Published bank fees that supervisors and builders still need in the BA pack:

### Instant and recall

| Operation | Fee |
|---|---|
| Instant Pay | N$30.00 |
| Electronic Payment Recall | N$250.00 |
| Consultant Assisted Stop Payment (personal) | N$167.00 |
| Consultant Assisted Stop Payment (business guide) | N$160.00 |

### Debit orders and collections

| Operation | Personal / Business cue |
|---|---|
| Internal Debit Order | CardWise/BankWise N$2.00; business Free |
| External Debit Order | CardWise/BankWise N$22.00; business N$32.45 |
| NamPay Successful Collection | N$20.00 personal standard |
| Delayed Successful Collection | N$30.00 personal / N$31.00 business row |
| Delayed Unsuccessful Collection | N$150.00 personal; business N$8.05 per day + 1.5% max N$200 on a delayed unsuccessful row |

### Transfers

| Operation | Fee |
|---|---|
| Electronic Transfers (ATM, App, Online) | N$2.00 |
| Consultant Assisted Transfers (branch) | N$109.00 (+ % on some cash/transfer rows) |
| Payments on FNB App / Cellphone (business) | N$5.00 |
| FNB ATM Payments (business) | N$14.50 |

### Prepaid and bill pay operations

| Operation | Fee |
|---|---|
| Prepaid electricity digital | Free |
| Prepaid airtime digital | N$2.60 (DigiPlus N$2.10) |
| DStv / Box Office | N$2.60 standard; DigiPlus N$4.10 |
| Pay2Cell FNB to FNB (DigiPlus) | Free |

### eWallet operations board

| Rule | Value |
|---|---|
| Daily send limit per channel | N$5,000 |
| Max eWallet balance | N$5,000 |
| Send fee bands | See ba_products / whatsapp_banking |
| Reversal | N$25.00 |
| ATM withdrawal from eWallet | First free, then N$14.00 |
| POS/CashPlus eWallet withdrawal | Free |
| Credit card as source | Not allowed |
| Temporary ATM PIN lifetime | 4 hours |
| Business bulk send | N$8.34 page / N$9.70 guide |

### Cash deposit operations (business)

| Channel | Fee |
|---|---|
| Consultant assisted branch | N$7.50 + tiered % |
| ADT | N$8.50 + 1.25% |
| CashPlus / branch / ADT when annual credits ≤ N$1.3m | Free |

Tiered branch deposit %: 4.01% / 3.59% / 3.46% / 3.31% across N$0–5k / 5–15k / 15–50k / >50k.

### Honouring and dishonour

Personal standard: Honouring Fee 1.5% of debit order value max N$200 (internal min N$3.00; external mins in guide). Dishonoured Payments same 1.5% max N$200 pattern. Do not invent exact external minima beyond guide text.

### SFPO operational idea

Single Fee Pricing Option: fixed monthly fee covering a bundle (examples in extract: 15 or 30 free electronic transactions; 3 or 8 free ATM withdrawals; free ATM deposits up to N$10,000 or N$25,000; unlimited free prepaid purchases). Quote the customer’s SFPO schedule; partial extract columns are not a full substitute for the printed SFPO page.

## Example questions (extended)

- What is the business external debit order fee?
- eWallet temporary PIN validity?
- ADT cash deposit fee?
- When are business cash deposits free?
- Instant Pay fee on personal and business?
- DigiPlus airtime fee vs standard airtime fee?

## Customer Billing — lifestyle reprints (July 2025)

| Item | Gold PAYU | Gold EPO | Platinum PAYU | Platinum EPO | Private Clients | Private Wealth | Senior |
|---|---|---|---|---|---|---|---|
| Monthly | N$53.00 | N$172.00 | N$83.00 | N$240.00 | N$315.00 | N$630.00 | Free |
| FNB ATM | N$14.50/N$500 | Up to N$2,000 free | N$14.50/N$500 | Up to N$5,000 free | Up to N$8,000 free | Free | N$14.50/N$500 |
| Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) | Same | Same | Same | Same | Same | Same |
| Branch cash | N$109.00 + 4.00% | Same | Same | Same | Same | Same | Same |
| International ATM/branch | N$68 + 3.00% | Same | Same | Same | Same | Same | Same |
| CashPlus withdrawals | N$50–2,000 N$3.50; N$2,001–4,000 N$10.00; >N$4,000 N$15.00 | Same | Same | Same | Same | Same | Same |
| Internal DO | N$2.00 | Free | N$2.00 | Free (EPO text) | Free | Free (EPO text) | N$2.00 |
| External DO | N$31.00 | Free | N$31.00 | Free (EPO text) | Free | Free (EPO text) | N$31.00 |
| Cashback POS | N$3.50 | Free | N$3.50 | Free | Free | Free | N$3.50 |

## Customer Billing — transmission / DigiPlus reprints

| Item | CardWise Zero | BankWise PAYU | BankWise EPO | LifeStart | Future | DigiPlus |
|---|---|---|---|---|---|---|
| Monthly | Free | N$19.00 | N$94.00 | N$7.00 | Free | Free |
| FNB ATM | First 3 free | N$14.50/N$500 | Up to N$1,000 free | Up to N$1,000 free | Up to N$1,000 free | Cardless N$13.50/N$500 |
| External DO | N$22.00 | N$22.00 | Free | N$22.00 | N$22.00 | — |
| Internal DO | N$2.00 | N$2.00 | Free | N$2.00 | N$2.00 | — |
| Cashback POS | Free | N$3.50 | Free | N$3.50 | N$3.50 | — |
| International ATM (LifeStart cell) | N$68+3% | N$68+3% | N$68+3% | N$16.50 per N$500 | N$68+3% | — |
| DigiPlus Instant Pay | — | — | — | — | — | N$30.00 |
| DigiPlus airtime / electricity / DStv | — | — | — | — | — | N$2.10 / Free / N$4.10 |

## Credit card ops reprint

| Card | Standard monthly | Linked monthly |
|---|---|---|
| Private Wealth | N$126.00 | Free |
| Private Clients | N$106.00 | Free |
| Platinum | N$95.00 | N$18.50 |
| Gold | N$48.00 | N$18.50 |

| Item | Fee |
|---|---|
| FNB ATM cash | N$14.50 per N$500 |
| Other bank ATM | N$7.20 + N$13.70 per N$500 (Max N$35) |
| Branch cash | N$109.00 + 4.00% |
| International ATM | N$68.00 + 3.00% |
| Card replacement | N$174.00 |
| Late payment / over limit | N$50.00 / N$50.00 |
| Budget facility setup | N$55.00 |
| Excess lounge visit | N$400.00 |
| International currency conversion | 2.75% |
| Prepaid airtime / electricity | N$2.60 / Free |

## Business monthly fees reprint

| Account | Monthly |
|---|---|
| Gold Business | N$74.00 |
| Platinum Business | N$136.00 |
| Enterprise Business | N$159.00 |

| Item | Fee |
|---|---|
| Instant Pay | N$30.00 |
| Prepaid airtime digital | N$2.60 |
| Prepaid electricity digital | Free |
| Electronic transfers FNB ATM/App/Online | N$2.00 |
| Electronic payment recall | N$250.00 |
| Payments App and Cellphone Banking | N$5.00 |
| FNB ATM payments | N$14.50 |
| Internal debit order | Free |
| eWallet bulk send | N$9.70 (business guide) |

## Standard personal ops lines reprint

| Item | Fee |
|---|---|
| Third-party ATM / Online / App PAYU | N$14.50 / N$8.00 / N$5.00 |
| Instant Pay | N$30.00 |
| Stop payment consultant-assisted | N$167.00 |
| Electronic payment recall | N$250.00 |
| eWallet reversal | N$25.00 |
| eWallet ATM withdrawal after first free | N$14.00 |
| Cash@Till / CashPlus bands (CardWise table) | N$3.50 / N$10.00 / N$15.00 |

## Clearing And Settlement reminder

Buffr rails for FNB: on-us `/bank/FNB/payments`; EnCR/EnDo via `/pis` → `/namclear` → `/niss`; INSTANT via `/ips`; CoF `/cof`; CoP `/cop`. Synthetic only — not live Namclear/IPS.

## GAPs

- SFPO full schedule pages beyond partial extract
- Exact external honouring minima beyond guide pattern
- Live eWallet clearing

## Rules for this file

- Fee authority: Personal Banking Pricing Guide 2025/2026 (effective 1 July 2025) and Business Pricing Guide July 2025.
- Do not invent lifestyle monthlies — guide cells are published above.
- Blank comparison cells stay Documented-gap.
- Buffr rails are synthetic only.

## More worked ops examples

| Question | Result |
|---|---|
| CardWise Zero monthly | Free |
| BankWise EPO monthly | N$94.00 |
| Gold EPO monthly | N$172.00 |
| Platinum PAYU monthly | N$83.00 |
| Private Wealth monthly | N$630.00 |
| LifeStart monthly | N$7.00 |
| eWallet reversal | N$25.00 |
| Stop payment personal consultant-assisted | N$167.00 |
| Business Gold monthly | N$74.00 |
| Credit card Gold standard monthly | N$48.00 |

## Ops engine labels

| Label | Published meaning |
|---|---|
| CARDWISE_3_FREE | First 3 FNB ATM free |
| BANKWISE_EPO_1K | Up to N$1,000 free local ATM/CashPlus/Cash at Till |
| GOLD_EPO_2K | Up to N$2,000 free |
| PLAT_EPO_5K | Up to N$5,000 free |
| PC_EPO_8K | Up to N$8,000 free |
| PW_FREE_ATM | Unlimited free local ATM/CashPlus/Cash at Till |
| EWALLET_SEND_BANDS | App 12/15/30/40; Cell 10/13/28/38 |
| EWALLET_LIMIT_5K | Daily send and balance N$5,000 |
| INSTANT_PAY_30 | Instant Pay N$30.00 |

## eWallet ops beat-by-beat

Sender: App / Online Banking / Cellphone (*140*321# path) / ATM → Send Money → cellphone number → amount → confirm. Not from Credit Card. Recipient: dial *140*392# for Get Cash temporary PIN (4 hours) → FNB ATM; or POS/CashPlus withdrawal Free. If no airtime: *140*999#.

## Standard pricing ops reprint

| Item | Fee |
|---|---|
| Third-party ATM | N$14.50 |
| Third-party Online Banking | N$8.00 |
| Third-party App/Cellphone PAYU | N$5.00 |
| Third-party App/Cellphone Future/Student/Senior | N$3.50 |
| Instant Pay | N$30.00 |
| DStv / Box Office standard | N$2.60 |
| Prepaid airtime standard digital | N$2.60 |
| Prepaid electricity standard digital | Free |
| Electronic payment recall | N$250.00 |
| Consultant-assisted stop payment | N$167.00 |
| App cardless ATM withdrawal | N$14.50 per N$500 |
| DigiPlus cardless | N$13.50 per N$500 |
| eWallet ATM after first free | N$14.00 |

## Clearing reminder

On-us `/bank/FNB/payments`; EnCR/EnDo via `/pis`→`/namclear`→`/niss`; INSTANT via `/ips`; CoF `/cof`; CoP `/cop`. institution_code=FNB. Synthetic only.

## CashPlus / Cash@Till ops cue

CashPlus withdrawal bands on transmission/lifestyle tables: N$50–N$2,000 N$3.50; N$2,001–N$4,000 N$10.00; greater than N$4,000 N$15.00 (DigiPlus CashPlus agents use N$4.00 on the lowest band). Cash@Till Free on CardWise benefits.

## Honouring minima reprint (July 2025)

Honouring Fee: 1.5% of debit-order value, max N$200.00. Guide minima: internal debit order min N$3.00; external debit order min N$46.50; swipes min N$6.00. Dishonoured Payments: same 1.5% max N$200 pattern with internal min N$3.00 and external min N$46.50.

