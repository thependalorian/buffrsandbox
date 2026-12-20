---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: ned_bian_ba_customers
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Customers
bian_service_domain: Sales; Relationship Management; Customer Care
institution: Nedbank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from Nedbank Namibia product pages and fee guides under source_consumed. Not a CBS. Not licensed advice.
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

# Customers — Nedbank Namibia

BIAN Business Area: Customers. Product choice and care only from published Namibia materials. Reject SA Savvy naming.

## Sales — product selection

| Customer signal | Published package to consider | Monthly fee (guide) |
|---|---|---|
| Net income N$2,999 or less | Basic Bank Account | N$0 |
| No income restriction / PAYU | Silver PAYU | N$20 |
| Gross income N$3,000–N$44,999 | Gold Bundle | N$172.99 |
| Gross income more than N$45,000 | Platinum Bundle | N$452 |
| Gross more than N$45,000, NQF 9, age 18–29 | Young Professional | N$227 |
| Golden years framing | Senior Account | N$75 |
| Student | Student Account | N$10.99 |
| Youth | Youth Account | N$0 |
| Wants PAYU on Gold/Platinum ladder | Gold PAYU / Platinum PAYU | N$82 / N$94 |
| Wallet without bank account | MobiMoney | No monthly management fee |

Opening requirements published on Silver page: residents 18+; Namibian ID, valid passport, or birth certificate for minors; primary account; payslip when fully employed; KYC. Gold/Platinum pages: ID and salary slip with income bands above.

Do not open live Nedbank accounts in sandbox. Direct apply/branch/call centre.

## Relationship Management

| Segment | Desk |
|---|---|
| Retail packages | Branch / digital / call centre |
| MobiMoney | USSD *140*002# / +264 81 959 2222 |
| Business / Corporate | Corporate Online / business desk — detailed CPS runtime Documented-gap |
| Private Wealth | Named on site navigation — sandbox runtime Documented-gap |
| Professional banking | Named on site navigation — sandbox runtime Documented-gap |

## Customer Care

### Contact numbers published on Namibia materials

| Use | Published contact |
|---|---|
| General enquiries (product page footers) | +264 81 959 2222 |
| MobiMoney client guide | +264 81 959 2222; serviceplus@nedbank.com.na |
| Legal footer | Nedbank Namibia Limited Reg No 73/04561; authorised financial institution and credit provider |

Sandbox does not file live tickets. Capture the issue summary, quote the fee line from Products when relevant, and direct the customer to the published number. Never invent ticket IDs.

### Care handoffs

| Ask | Home |
|---|---|
| Which account / fee | Products |
| How to bank digitally / MobiMoney | Channels / MobiMoney digital file |
| Fraud / lost card / OTP scam | Finance And Risk |
| Licence / brand entity | Business Management |

## Sales objection handling

| Objection | Response |
|---|---|
| Fees too high on Silver | Compare Basic (if income qualifies) or Gold Bundle if heavy electronic use |
| I only want cash | Quote own-ATM vs other-bank ATM and branch min fees for their package |
| I want WhatsApp banking | Nedbank Namibia published MobiMoney / USSD / Money App — not WhatsApp Banking in this pack |
| Open it here | Sandbox cannot open live Nedbank accounts |
| Waive my fee | Assistant cannot waive; quote guide and offer call centre |
| SA Savvy product | Rejected for Namibia pack — do not quote |

## Consent and privacy (light)

Open-banking consent is Buffr Sandbox consent. Bank marketing consent and credit-bureau consent are bank processes — full privacy notice text not held under source_consumed in this pass; mark Documented-gap for exact form wording and direct to bank privacy materials / call centre. Never ask for ID document images in chat.

## Example questions

- Which Nedbank Namibia package fits income around N$20,000 gross?
- Silver versus Gold Bundle monthly fee?
- Who do I call for a debit-order switch?
- Can sandbox open a Nedbank account?
- Is Savvy offered in this Namibia pack?

## Seeded vs Documented-gap

Seeded: package fee quotes and selection table from the guide. Documented-gap: live CRM, live complaint tickets, full privacy notice body (until consumed), Private Wealth / professional banking runtimes.

## Eligibility reprints (product pages + guide)

### Silver PAYU

- No income restrictions; open to low, middle and high income earners.
- Residents 18+; Namibian ID, valid passport, or birth certificate for minors.
- Should be the client’s primary account.
- Proof of income (payslip) when fully employed; other source-of-funds criteria apply; KYC.
- Benefits named: affordable pricing; access to overdrafts, personal loans and credit card if credit criteria met; funeral and insurance cover access.
- Card named on page: Gold Cheque Card (POS, ATM, branch, CashOut, online).
- Channels: Internet Banking and USSD; Money App including freeze/unfreeze cards; PayToday with Gold Cheque Card.

### Gold Bundle

- Gross monthly income between N$3,000 and N$44,999; age 18+; ID and salary slip.
- Monthly N$172.99.
- Benefits: free internal and external debit orders; free standing orders; free own-account transfers and account payments; free POS swipes; free Cellphone Banking / Money App / Online Banking subscription; free embedded funeral cover N$10,000; Gold Cheque Card; credit/overdraft/personal loan and home/vehicle loans subject to approval.

### Platinum Bundle / Young Professional

- Platinum: gross monthly income more than N$45,000; age 18+; ID and salary slip; monthly N$452.
- Young Professional: earn more than N$45,000 gross; NQF 9; age 18–29; monthly N$227.
- Shared benefit themes: free standing orders; free internal/external debit orders; free POS; free own-account transfers and electronic payments; free Cellphone Banking / Money App / Online Banking; 2 free ATM withdrawals a month; cheque card paths; credit/overdraft/personal loan subject to approval.
- Platinum Credit Card Paragon Lounge note applies to Platinum Credit Card only.

### Basic / Senior / Student / Youth cues

| Package | Published cue |
|---|---|
| Basic | Net monthly income N$2,999 or less; age 18+; ID; monthly N$0; min opening balance N$20 |
| Senior | Monthly N$75; free ATM withdrawals on guide; credit interest from min balance N$10,000; age proof Documented-gap beyond golden-years wording |
| Student | Monthly N$10.99; student proof Documented-gap beyond name |
| Youth | Monthly N$0; age criteria Documented-gap beyond name |

## Care fee dispute scripts

| Customer says | Assistant does |
|---|---|
| Charged for Online Banking | Ask package; Gold/Platinum/Senior Free; Silver/Youth N$32.50; Gold/Platinum PAYU N$62.50 |
| ATM fee surprise | Ask Nedbank vs other-bank ATM and package; Basic has 3 free; Senior Free; Silver min N$9 |
| Want Savvy | Reject — Namibia Silver/Gold/Platinum only |
| Open account in chat | Refuse; direct branch / digital apply / +264 81 959 2222 |
| Lost phone with MobiMoney | +264 81 959 2222; deactivate via contact centre |

## Virtual branch services (published list)

Opening accounts; resolving queries; authenticated electronic statements; loan and investment applications; Notice Account withdrawal requests; switching salary account; switching debit orders; freeze or unfreeze stolen cards; ordering new cards. Sandbox cannot perform these — hand to call centre.

## Example questions (more)

- Silver income restriction?
- Gold Bundle funeral cover amount in guide benefits?
- Young Professional age and NQF criteria?
- Basic minimum opening balance?
- Who freezes a stolen card?

## Monthly cue card (care)

| Package | Monthly |
|---|---|
| Basic / Youth | N$0 |
| Student | N$10.99 |
| Silver PAYU | N$20 |
| Diamond Savings | N$30 |
| Senior | N$75 |
| Gold PAYU | N$82 |
| Platinum PAYU | N$94 |
| Gold Bundle | N$172.99 |
| Young Professional | N$227 |
| Platinum Bundle | N$452 |

## Relationship notes

- Platinum Bundle aims at high-net-worth clients who prefer electronic (product page).
- Private Wealth and Professional Banking appear in site navigation — sandbox runtime Documented-gap.
- MobiMoney is a wallet for customers with or without a Nedbank bank account.
- SA Savvy naming is rejected for this Namibia pack.

## Complaints honesty

Sandbox does not file live Nedbank complaints or tickets. Capture the issue, quote the fee line, and direct to +264 81 959 2222. Never invent ticket numbers or Ombudsman steps not in source_consumed.

## Opening requirements reprint

| Package | Published requirements |
|---|---|
| Silver | 18+; ID/passport/birth cert; primary account; payslip if employed; KYC |
| Gold Bundle | 18+; ID and salary slip; gross N$3,000–N$44,999 |
| Platinum Bundle | 18+; ID and salary slip; gross more than N$45,000 |
| Young Professional | 18–29; NQF 9; ID and salary slip; gross more than N$45,000 |
| Basic | 18+; ID; net income N$2,999 or less; min opening N$20 |
| MobiMoney | ID/passport in Namibia + cellphone; no bank account required |

## Card and channel benefits named on Silver page

Gold Cheque Card: POS swipe/dip; ATM cash; in-branch withdrawals; CashOut; online purchases. Internet Banking and USSD: beneficiary payments; own-account transfers; third-party payments (DStv/GOtv examples); electricity; airtime. Money App adds freeze/unfreeze cards. PayToday with Gold Cheque Card: send money to contacts; pay businesses.

## Care worked examples

| Ask | Answer |
|---|---|
| Cheapest monthly with income N$2,500 net | Basic N$0 if qualifies |
| No income proof / PAYU | Silver N$20 |
| Heavy electronic use N$15,000 gross | Gold Bundle N$172.99 |
| Age 25 NQF 9 earning N$50,000 | Young Professional N$227 |
| Wallet only | MobiMoney — no monthly management fee |

## Consent honesty

Open-banking consent is Buffr Sandbox consent. Bank marketing consent and credit-bureau consent are bank processes. Full privacy notice body is Documented-gap until consumed under source_consumed. Never ask for ID document images in chat.

## Sales objection board (expanded)

| Objection | Response |
|---|---|
| Fees high on Silver | Compare Basic if income qualifies; Gold Bundle if heavy electronic use |
| Only use cash | Quote Nedbank ATM vs other-bank ATM vs branch N$88+ band |
| Want WhatsApp banking | MobiMoney / USSD / Money App — not WhatsApp Banking |
| Open it here | Sandbox cannot open live Nedbank accounts |
| Waive fee | Cannot waive; quote guide; +264 81 959 2222 |
| SA Savvy | Rejected for Namibia pack |
| Platinum lounge access | Paragon Lounge note applies to Platinum Credit Card only |

## Example questions (still more)

- Basic opening balance?
- Silver primary-account rule?
- Gold Bundle income band?
- Young Professional NQF requirement?
- Senior monthly fee?
- MobiMoney registration fee?
- Who switches debit orders via virtual branch framing?
- Platinum Bundle monthly?
- Diamond Savings monthly?
- Gold PAYU local POS?
- Student Online Banking blank cell handling?

## Sales eligibility board (guide reprint)

| Package | Criteria cue | Monthly |
|---|---|---|
| Basic | Net monthly income N$2,999 or less; age 18+; ID | N$0 |
| Gold Bundle | Gross N$3,000–N$44,999; age 18+; ID and salary slip | N$172.99 |
| Young Professional | Gross more than N$45,000; NQF 9; age 18–29 | N$227 |
| Platinum Bundle | Gross more than N$45,000; age 18+; ID and salary slip | N$452 |
| Senior | Published senior criteria on guide | N$75 |
| Silver PAYU | Primary-account rule on Silver page | N$10.99 |
| Youth | Published youth criteria | N$0 |
| Student | Published student criteria; Online Banking blank cell = Documented-gap | N$0 |
| Gold PAYU | PAYU column on guide | N$94 |
| Platinum PAYU | PAYU column on guide | N$82 |
| Diamond Savings | Savings column on guide | N$30 |

## Care prepaid and beneficiary cue

Prepaid airtime on Banking Fees retail column is N$2.20. Student / Youth free prepaid airtime where the guide marks Free. Beneficiary payment Money App style columns often list N$4.70; Online Banking beneficiary payment often lists N$13.50 — quote the channel the customer used.

## Relationship honesty

Synthetic Nedbank customers demonstrate AIS balances and PIS payments. They are not the live Nedbank Namibia base. CDD refresh, credit-bureau pulls, and live card freeze are Documented-gap. Sandbox cannot open, close, or waive live Nedbank accounts.
