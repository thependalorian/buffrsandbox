---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: ned_bian_ba_operations
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Operations
bian_service_domain: Clearing And Settlement; Operational Services
institution: Nedbank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from Nedbank Namibia fee guides under source_consumed. Not a CBS. Not licensed advice.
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

# Operations — Nedbank Namibia

BIAN Business Area: Operations. Quote package and shared fee lines from Products / Banking Fees. Do not invent NAD amounts. Blank guide cells stay Documented-gap.

## Clearing And Settlement (Buffr Sandbox rails)

| Stream | Surface |
|---|---|
| On-us | `/bank/:institution/payments` |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` |
| INSTANT (NRTC alias) | `/pis` → `/ips` → `/niss` |
| CoF | `/cof` |
| CoP | `/cop` (sandbox extension) |

These rails are synthetic. They are not live Namclear or IPS connectivity. institution_code=NED.

## Customer Billing — package engines

Full tables live in Products. Ops quick reference (Transactional Product Guide 2025/26):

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

Shared ops fees (Banking Fees 2025):

| Item | Fee |
|---|---|
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500 (max N$35) |
| Branch cash withdrawal | N$88 + N$3 per N$100 |
| International ATM cash | N$66 + N$3 per N$100 |
| CashOut | N$5 |
| Stop payment | N$153 |
| Channel recall | N$358 |
| Failed / reversed debit order | 1.5% (min N$48; max N$200) |
| Card replacement | N$202 |
| Stop orders | N$32 |
| Send Money N$0–500 / 501–1000 / 1001–1500 / 1501–4000 / 4001–5000 | N$12.50 / N$24 / N$32 / N$37.50 / N$38.50 |

Cash deposit: Free on guide package columns that list it; Banking Fees note — individuals and SMEs with annual turnover N$1.3m or less no cash deposit fee; above that, business cash deposit fee applies (exact schedule cell Documented-gap where OCR lost labels).

## Operational Services

| Service | Published posture |
|---|---|
| Debit orders / stop orders / stop payments | Fee lines above; establishment process Documented-gap beyond fee |
| Statements | Package digital statements Free where listed; provisional statement fees Documented-gap where unpaired in Banking Fees OCR |
| Card issue / replace | First Free; replacement N$202 |
| MobiMoney wallet ops | Channels / MobiMoney digital file |
| Business host-to-host / CPS | Named on marketing extracts historically — detailed fee schedule not in source_consumed fee books this pass → Documented-gap; business desk |

## Worked ops examples

| Question | Result |
|---|---|
| Gold Bundle monthly bill | N$172.99 |
| Basic fourth Nedbank ATM of N$1,000 | After 3 free: N$3 × 10 = N$30 |
| Silver PAYU own-ATM N$200 | N$3.50 per N$100 → N$7; min N$9 → N$9 |
| Send Money N$2,000 | Band N$1,501–N$4,000 → N$37.50 |
| Stop payment | N$153 |

## Example questions

- What is stop payment on Banking Fees 2025?
- Basic Bank Account own-ATM free count?
- CashOut fee?
- Does sandbox clear live Namclear?

## Seeded vs Documented-gap

Seeded: synthetic NED payment rails; fee quotes from guides. Documented-gap: live Namclear/IPS, business CPS fee books, unpaired OCR various-fees rows, installment-sale legal text dumps (not fee authority for retail ops).

## Operational Services — full package billing reprints

### Gold Bundle / Young Professional / Platinum Bundle / Senior

| Item | Gold Bundle | Young Professional | Platinum Bundle | Senior |
|---|---|---|---|---|
| Monthly service fee | N$172.99 | N$227 | N$452 | N$75 |
| Cash deposit | Free | Free | Free | Free |
| Nedbank ATM | N$3 per N$100 | 2 free then N$3 per N$100 | 2 free then N$3 per N$100 | Free |
| Non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) | Same | Same | Same |
| Branch cash | N$88 + N$3 per N$100 | Same | Same | Same |
| International ATM | N$66 + N$3 per N$100 | Same | Same | Same |
| CashOut | N$5 | N$5 | N$5 | N$5 |
| Local POS | Free | Free | Free | Free |
| International POS | Free | Free | Free | N$5.50 + N$3 per N$100 |
| Internal / external debit order | Free / Free | Free / Free | Free / Free | Free / Free |
| Online Banking subscription | Free | Free | Free | Free |
| Online Banking Nedbank / non-Nedbank | Free / Free | Free / Free | Free / Free | Free / Free |
| Money app beneficiary / transfer / airtime / electricity | Free | Free | Free | Free |
| USSD beneficiary / transfer / airtime / electricity | Free | Free | Free | Free |

### Youth / Student / Basic / Silver PAYU

| Item | Youth | Student | Basic | Silver PAYU |
|---|---|---|---|---|
| Monthly service fee | N$0 | N$10.99 | N$0 | N$20 |
| Cash deposit | Documented-gap (blank) | Documented-gap (blank) | Free | Free |
| Nedbank ATM | N$3 per N$100 | N$3 per N$100 | 3 free then N$3 per N$100 | N$3.50 per N$100 (min N$9; max N$90) |
| Non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) | Same | Same | Same |
| Branch cash | N$88 + N$3 per N$100 | Same | Same | Same |
| International ATM | N$66 + N$3 per N$100 | Same | Same | Same |
| CashOut | N$5 | N$5 | N$5 | N$5 |
| Local POS | Free | Free | N$6 | N$6.80 |
| International POS | N$5.50 + N$3 per N$100 | Same | Same | Same |
| Internal / external debit order | N$17 / N$32 | N$17 / N$32 | N$17 / N$32 | N$17 / N$32 |
| Online Banking subscription | N$32.50 | Documented-gap (blank) | Free | N$32.50 |
| Online Banking Nedbank | N$15 | Documented-gap (blank) | Free | N$15 |
| Online Banking non-Nedbank | N$15 | Free | N$15 | N$15 |
| Money app beneficiary | N$13.50 | N$13.50 | N$13.50 | N$4.70 |
| Money app airtime | N$2.20 | Free | N$2.20 | N$2.20 |
| USSD beneficiary | N$4.70 | Free | N$4.70 | N$4.70 |
| USSD airtime | N$2.20 | Free | N$2.20 | N$2.20 |

### Gold PAYU / Platinum PAYU / Diamond Savings

| Item | Gold PAYU | Platinum PAYU | Diamond Savings |
|---|---|---|---|
| Monthly service fee | N$82 | N$94 | N$30 |
| Cash deposit | Free | Free | Free |
| Nedbank ATM | N$3 per N$100 | N$3 per N$100 | N$3 per N$100 |
| Non-Nedbank ATM | N$7.20 + N$13.70 per N$500 (max N$35) | Same | Same |
| Branch cash | N$88 + N$3 per N$100 | Same | Same |
| International ATM | N$66 + N$3 per N$100 | Same | Same |
| CashOut | N$5 | N$5 | N$5 |
| Local POS | N$11.50 | N$11.50 | N$11.50 |
| International POS | N$5.50 + N$3 per N$100 | Same | Same |
| Internal / external debit order | N$17 / N$32 | Same | Same |
| Online Banking subscription | N$62.50 | N$62.50 | N$62.50 |
| Online Banking payments | N$15 | N$15 | N$15 |
| Money app beneficiary / transfer / airtime / electricity | N$13.50 / Free / N$2.20 / Free | Same | Same |
| USSD beneficiary / transfer / airtime / electricity | N$4.70 / Free / N$2.20 / Free | Same | Same |

### Banking Fees 2025 shared ops lines

| Item | Fee |
|---|---|
| Opening / closing current or savings | Free / Free |
| Savings minimum balance | N$100 |
| First card / replacement | Free / N$202 |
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
| Send Money bands | N$12.50 / N$24 / N$32 / N$37.50 / N$38.50 |

Cash deposit free note: individuals and SMEs with annual turnover N$1.3 million or less — no cash deposit fee; above that, business cash deposit fee applies (exact unpaired OCR amounts Documented-gap).

### MobiMoney ops limits and fees

| Item | Published |
|---|---|
| Daily deposit / balance / cash withdrawal limits | N$5,000 / N$5,000 / N$5,000 |
| Nedbank account ↔ wallet | Free |
| Electricity / water / airtime+data / bills / receive deposit | Free / N$2.30 / N$13.00 / Free / N$0.00 |
| Send Money bands | Same as Banking Fees |
| ATM withdrawal fee conflict | First monthly free thereafter N$11.99 vs ATM withdrawal Free — quote both |

### More worked ops examples

| Question | Result |
|---|---|
| Platinum Bundle monthly | N$452 |
| Young Professional monthly | N$227 |
| Senior own-ATM | Free |
| Student monthly | N$10.99 |
| Youth Online Banking subscription | N$32.50 |
| Silver PAYU Money app beneficiary | N$4.70 |
| Diamond Savings monthly | N$30 |
| Gold PAYU local POS | N$11.50 |
| Channel recall | N$358 |
| Card replacement | N$202 |
| MobiMoney daily withdrawal limit | N$5,000 |

## GAPs

- Exact EFT / RTGS batch cut-offs: Documented-gap
- Live Namclear / IPS: not claimed
- Business CPS host-to-host fee schedule: Documented-gap (not in consumed fee books)
- Unpaired OCR rows under advances / FX / guarantees: Documented-gap — do not invent

## Rules for this file (expanded)

- Quote only Banking Fees 2025, Basic Banking Fees 2025, and Transactional Product Guide 2025/26 cells.
- Blank guide cells stay Documented-gap — never copy a fee from another package to fill a blank.
- Bundle fee engines are labels for the simulator; sandbox does not execute Nedbank billing.
- Payment rails below are Buffr synthetic rails only.

## Customer Billing — Send Money and MobiMoney ops board

| Amount | Send Money fee |
|---|---|
| N$0–N$500 | N$12.50 |
| N$501–N$1,000 | N$24 |
| N$1,001–N$1,500 | N$32 |
| N$1,501–N$4,000 | N$37.50 |
| N$4,001–N$5,000 | N$38.50 |

| MobiMoney item | Fee / limit |
|---|---|
| Daily deposit / balance / cash | N$5,000 each |
| Account ↔ wallet | Free |
| Electricity / water / airtime+data / bills | Free / N$2.30 / N$13.00 / Free |
| Receive deposit | N$0.00 |
| ATM fee conflict | First monthly free thereafter N$11.99 vs Free — quote both |

## Example questions (more)

- Channel recall fee?
- Silver PAYU local POS?
- Youth Online Banking subscription?
- Diamond Savings monthly?
- MobiMoney airtime and data fee?

## Ops fee engine labels (simulator)

| Label | Meaning |
|---|---|
| BASIC_3_FREE_ATM | First 3 Nedbank ATM free then N$3/N$100 |
| SENIOR_FREE_ATM | Nedbank ATM Free |
| PLAT_YP_2_FREE_ATM | First 2 Nedbank ATM free then N$3/N$100 |
| SILVER_ATM_MINMAX | N$3.50/N$100 min N$9 max N$90 |
| CASHOUT_5 | CashOut N$5 |
| STOP_PAY_153 | Stop payment N$153 |
| RECALL_358 | Channel recall N$358 |
| CARD_REPLACE_202 | Replacement N$202 |
| SEND_MONEY_BANDS | N$12.50 / N$24 / N$32 / N$37.50 / N$38.50 |

These labels do not invent fees; they index published cells for sandbox billing demos.

## Branch vs digital cost cue

Branch cash N$88 + N$3 per N$100 is the expensive cash path on guide columns. Prefer Nedbank ATM / Money App / USSD per package table. Other-bank ATM always carries the N$7.20 + N$13.70 per N$500 max N$35 band on guide columns.

## International and POS ops cues

| Item | Typical guide fee |
|---|---|
| International ATM cash | N$66 + N$3 per N$100 |
| Local POS on Gold/Platinum bundles | Free |
| Local POS on Basic | N$6 |
| Local POS on Silver PAYU | N$6.80 |
| Local POS on Gold/Platinum PAYU / Diamond | N$11.50 |
| International POS on Senior | N$5.50 + N$3 per N$100 |
| International POS on Basic/Silver/Youth/Student/PAYU | N$5.50 + N$3 per N$100 |

Fee effective window on Banking Fees / Basic: 3 March 2025 to 1 March 2026; VAT included unless indicated otherwise.

## Clearing reminder

On-us `/bank/NED/payments`; EnCR/EnDo `/pis`→`/namclear`→`/niss`; INSTANT `/pis`→`/ips`→`/niss`; CoF `/cof`; CoP `/cop`. Synthetic only — not live Namclear or IPS. institution_code=NED.

## Shared ops fee reprint

| Item | Fee |
|---|---|
| Stop payment | N$153 |
| Channel recall | N$358 |
| Card replacement | N$202 |
| Stop orders | N$32 |
| Failed/reversed DO | 1.5% min N$48 max N$200 |
| CashOut | N$5 |
| International declines ATM/POS | N$6 |
| International cross-border transactions | N$100 |
| Prepaid airtime (Banking Fees column) | N$2.20 |
| Electronic transfers (Banking Fees column) | N$15 |
| Third-party payments (Banking Fees column) | N$15 |
