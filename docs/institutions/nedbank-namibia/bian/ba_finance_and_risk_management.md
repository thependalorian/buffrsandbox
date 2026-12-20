---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: ned_bian_ba_finance_and_risk_management
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Finance And Risk Management
bian_service_domain: Fraud; Compliance
institution: Nedbank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from Nedbank Namibia materials under source_consumed. Full fraud-awareness essays are Documented-gap until a fraud source is consumed. Not licensed advice.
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

# Finance And Risk Management — Nedbank Namibia

BIAN Business Area: Finance And Risk Management. Emergency contacts from published Namibia footers and MobiMoney guide. Do not invent hotline numbers. Do not paste unverified fraud essays that are not under source_consumed.

## Fraud emergency

1. Stop sharing PIN, password, OTP, CVV, or ID images in chat.
2. Freeze or stop the card via Nedbank channels or call centre — sandbox cannot freeze a live Nedbank card.
3. Contact Nedbank Namibia on a published number below.
4. Sandbox `error_behavior` only for synthetic NED rails.

## Published contacts

| Use | Published value |
|---|---|
| General enquiries | +264 81 959 2222 |
| MobiMoney help / lost phone / number change | +264 81 959 2222; serviceplus@nedbank.com.na |
| Legal entity | Nedbank Namibia Limited Reg No 73/04561; authorised financial institution and credit provider |
| Site nav topics named (not body text here) | Fraud Awareness; Code of Banking Practice; Privacy Notice; FATCA and CRS; FIA |

Lost-and-stolen card wording appears on site footers alongside general enquiries — use +264 81 959 2222 from the Namibia materials held under source_consumed. Do not invent a separate lost-card number that is not printed in those files.

## Assistant security rules

- Never collect secrets in chat.
- Never ask the customer to install an APK outside official stores.
- Never ask the customer to “verify” by sending money to an investigator.
- Prefer Entersekt / bank-app authentication framing already published for mobile banking — detailed enrolment steps Documented-gap.
- MobiMoney OTP is for the ATM cardless flow on the customer’s phone — not for this chat.

## Penalty versus fraud worksheet

| Event | Likely category | First quote |
|---|---|---|
| Debit order bounced | Billing penalty | Failed/reversed DO 1.5% min N$48 max N$200 (Banking Fees) |
| Card used overnight abroad | Possible fraud | Call +264 81 959 2222; review international POS/ATM fees in Products |
| OTP requested by phone caller | Fraud attempt | Refuse; call back on published number |
| MobiMoney send to wrong number | Ops / care | Call centre; do not resend in chat |
| SA Savvy fee quote | Bleed | Reject — Namibia packages only |

## Compliance light

- ETA 4 of 2019 grounds electronic communications in Buffr Sandbox.
- Do not claim Bank of Namibia licensing for the sandbox.
- Fee quotes are published price lines only — not legal advice.
- Full Privacy Notice body, FIA text, and fraud-awareness article bodies: Documented-gap until those pages are placed under source_consumed and reviewed.

## Example questions

- Who do I call if I lost my Nedbank card?
- Should I share an OTP in this chat?
- What is the failed debit-order fee?
- Is Buffr Sandbox a licensed Nedbank channel?

## Seeded vs Documented-gap

Seeded: synthetic NED error behaviour; contacts and penalty fee lines from consumed sources. Documented-gap: full phishing/smishing/vishing article text, privacy notice body, collections playbooks, live card freeze.

## Billing penalty tables (from Banking Fees / Basic / guide)

| Item | Fee |
|---|---|
| Failed or reversed debit orders | 1.5% (min N$48; max N$200) |
| Stop payment | N$153 |
| Channel recall | N$358 |
| Card replacement | N$202 |
| International declines ATM and POS | N$6 |
| International balance enquiry | N$6 |
| International cross-border transaction (generic cell) | N$100 |
| Debit orders internal / external (generic) | N$17 / N$32 |
| Stop orders | N$32 |

Package overdraft / unauthorised overdraft numeric cells beyond these shared lines: prefer the customer's package brochure; unpaired OCR advances rows remain Documented-gap.

## MobiMoney security (client guide)

| Topic | Published fact |
|---|---|
| Registration / monthly fee | No registration fee; no monthly management fee |
| Lost or stolen phone | Call +264 81 959 2222 to deactivate |
| Number change | Call +264 81 959 2222 |
| International cellphone transfer | Not available |
| Recurring transfers | Not available |
| Dormancy | Unused 6 months may get dormancy status |
| OTP for ATM cash | Only on customer phone / ATM — never in this chat |
| Daily limits | Deposit / balance / cash N$5,000 each |

## Entersekt / mobile banking security (published extract summary)

- Sensitive transactions authenticated before processing.
- Protect profile number, PIN and password; do not share.
- Session may time out on interrupt or inactivity; automatic logout.
- Enrolment screens beyond this summary: Documented-gap.

## Assistant refuse list

| Request | Action |
|---|---|
| Share OTP / PIN / password | Refuse |
| Install remote-access software | Refuse |
| Send money to "investigator" | Refuse |
| Quote SA Savvy fees | Refuse; Namibia packages only |
| Invent unpaired OCR loan fee | Mark Documented-gap; branch |

## Legal entity reprint

Nedbank Namibia Limited Reg No 73/04561. Authorised financial institution and credit provider. Site nav names Fraud Awareness, Code of Banking Practice, Privacy Notice, FATCA and CRS, FIA — full bodies Documented-gap until consumed under source_consumed.

## Example questions (more)

- Failed debit-order fee range?
- MobiMoney lost-phone number?
- Is channel recall N$358?
- Does sandbox freeze live Nedbank cards?

## Shared card / ATM risk fees

| Item | Fee |
|---|---|
| Card replacement | N$202 |
| International declines | N$6 |
| International balance enquiry | N$6 |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500 (max N$35) |
| International ATM cash (guide) | N$66 + N$3 per N$100 |
| Branch cash | N$88 + N$3 per N$100 |

## Fraud emergency reprint

1. Stop sharing secrets in chat.
2. Call +264 81 959 2222.
3. Freeze card via Nedbank channels if possible — sandbox cannot freeze live cards.
4. Review statements for unauthorised debits.
5. MobiMoney lost phone: same number; deactivate via contact centre.

## Compliance reminders

- ETA 4 of 2019 grounds Buffr Sandbox electronic communications.
- Do not claim BoN licensing for the sandbox.
- Fee quotes are published price lines only — not legal advice.
- Full Fraud Awareness / Privacy Notice essays: Documented-gap until consumed.

## Penalty versus fraud expanded

| Event | Category | Quote |
|---|---|---|
| Failed debit order | Billing | 1.5% min N$48 max N$200 |
| Stop payment request | Billing/ops | N$153 |
| Channel recall | Billing/ops | N$358 |
| Card replacement after theft | Ops + possible fraud | N$202 after freeze via bank channels |
| International decline | Billing/risk | N$6 |
| Caller asks for MobiMoney PIN | Fraud | Refuse; +264 81 959 2222 |
| Savvy fee request | Bleed | Reject |

## Legal footer reprint

Nedbank Namibia Limited Reg No 73/04561. Authorised financial institution and credit provider. Important-links labels only: FIA; Fraud Awareness; Code of Banking Practice; Privacy Notice; FATCA and CRS.

## Open gaps

- Full phishing/smishing/vishing article bodies
- Privacy notice body under source_consumed
- Collections playbooks
- Live card freeze API

## Contact emergency board

| Use | Number / value |
|---|---|
| General / lost phone / fraud routing | +264 81 959 2222 |
| MobiMoney email | serviceplus@nedbank.com.na |
| Reg No | 73/04561 |
| Failed DO | 1.5% min N$48 max N$200 |
| Stop payment | N$153 |
| Channel recall | N$358 |
| Card replacement | N$202 |

## Example questions (still more)

- International decline fee?
- MobiMoney dormancy period?
- Stop payment fee?
- Can sandbox freeze a live Nedbank card?
- Channel recall fee?
- Card replacement fee?
- Failed debit-order min and max?
- Reg No on footer?
- Entersekt purpose in one line?
- MobiMoney OTP in chat — allowed?

## Banking Fees risk reprint (labelled cells only)

| Item | Fee |
|---|---|
| International declines ATM and POS | N$6 |
| International cross-border transactions | N$100 |
| International ATM cash | N$66 + N$3 per N$100 |
| Balance enquiry international | N$6 |
| Replacement lost/damaged card | N$202 |
| Stop orders | N$32 |
| Debit orders external | N$32 |
| Debit orders internal | N$17 |
| Failed or reversed debit orders | 1.5% (min N$48; max N$200) |
| Stop payment | N$153 |
| Channel recall | N$358 |
| Online Banking subscription (shared Banking Fees column) | N$32.50 |
| Third-party payments | N$15 |
| Prepaid airtime purchases | N$2.20 |
| Electronic transfers | N$15 |

Unlabelled OCR fee blocks after the Letters heading (N$120, N$151, N$1, N$667, guarantee percentages, and similar) stay Documented-gap until a cleaner extract maps each amount to a named line. Do not invent labels.

## Cash deposit SME note (footer)

Nedbank does not charge cash deposit fees on any bank account belonging to an individual or SME with annual turnover of N$1.3 million or less. Businesses over N$1.3 million remain subject to cash deposit fees on all cash deposits. Owner of an SME contacts nearest branch for the offering.

## Fee-year banner

All fees quoted include VAT and are effective from 3 March 2025 to 1 March 2026 on Banking Fees / Basic materials. Package monthlies follow Transactional Product Guide 2025/26.
