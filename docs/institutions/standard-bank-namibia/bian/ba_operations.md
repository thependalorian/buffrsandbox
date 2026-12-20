---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_bian_ba_operations
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Operations
bian_service_domain: Clearing And Settlement; Operational Services; Customer Billing
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis. Buffr rails are synthetic. Fee lines from 2025 Bank Charges Poster and 2025 brochures.
source_files:
  - source_consumed/pricing/bank_charges_poster_2025.md
  - source_consumed/pricing/basic_blue_account_2025.md
  - source_consumed/pricing/classic_account_2025.md
  - source_consumed/pricing/achiever_banking_2025.md
last_reviewed: 2026-11-09
embed: false
---

# Operations — Standard Bank Namibia

## Rules for this file

- Fee engines are not executed in sandbox. Quote only published 2025 tables below or in Products.
- Payment rails below are Buffr synthetic rails. They are not live Namclear or IPS connectivity.
- Do not invent NAD amounts. Prefer product brochure for monthly management; prefer the poster for shared ATM, Blue Voucher, stop-payment and penalty bands when both speak.

## Clearing And Settlement (Buffr Sandbox rails)

| Stream | Surface |
|---|---|
| On-us | `/bank/:institution/payments` |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` |
| INSTANT (NRTC alias) | `/pis` → `/ips` → `/niss` |
| CoF | `/cof` |
| CoP | `/cop` (sandbox extension) |

Institution code for Standard Bank Namibia seeded ASPSP: SB.

### Bank-published payment facts (customer language)

| Payment type | Published 2025 note |
|---|---|
| Electronic subscription (IB / App / Cellphone) | Free |
| Inter-account transfer (digital / ATM) | N$5.50 on Classic PAYT; Free on Achiever bundled; N$5.50 on Basic Blue |
| Electronic account payment — own bank | Free on Basic Blue; N$13.00 on Classic PAYT; Free on Achiever bundled |
| Electronic account payment — other bank | N$13.00 on Basic Blue / Classic PAYT; Free on Achiever bundled |
| Internal debit order | Free on Basic Blue; N$12.00 on Classic / Achiever |
| External debit order | Free on Basic Blue; N$32.00 on Classic / Achiever |
| Stop payment | N$160.00 |
| SADC-RTGS CMA outwards below N$1m / N$1m–N$5m | N$20.00 / N$30.00 |
| Prepaid electricity (digital) | Free |
| Prepaid airtime / MTC contract (digital) | N$2.60 (Free on Achiever bundled) |
| TV subscription (digital) | N$2.60 (Free on Achiever bundled) |
| Rates and taxes (digital) | Free |

## Operational Services / Customer Billing

### Opening, cards, cash

| Item | Basic Blue | Classic PAYT | Achiever bundled / PAYT |
|---|---|---|---|
| Monthly management | Free | N$65.50 | N$169.00 / N$76.50 |
| Account open / close | Free / Free | Free / Free | Free / Free |
| First ATM card | Free | Free | Free |
| Card replacement | N$202.50 | N$202.50 | N$202.50 |
| Cash deposit (branch counter) | Free | Free | Free |
| Cash withdrawal branch counter | N$4.50 per N$100, min N$100 | N$4.50 per N$100, min N$100 | Same band on brochure |
| Own ATM cash | 3 free/month then N$2.70/N$100 min N$13.50 | N$2.70/N$100 min N$13.50 | N$2.70/N$100 min N$13.50 |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500, max N$35 | Same | Same |
| International ATM cash | N$62.50 + 3.20% | Same | Same |
| Debit card purchase local | N$5.00 | N$5.00 | Free bundled / N$5.00 PAYT |
| Debit card purchase international | N$5.00 + 3% | N$5.00 + 3% | N$5.00 + 3% |

### Statements, alerts, confirmations

| Item | Fee |
|---|---|
| Monthly statement (normal) | Free |
| Reprint provisional statement in-branch | N$1.00 per page |
| ATM mini statement | N$5.50 |
| Digital statement / mini statement | Free |
| Alert email / SMS | Free |
| MyUpdates | N$12.50 |
| Bank confirmation letter | N$25.00 |
| Balance enquiry own ATM | Free |
| Balance enquiry other-bank ATM | N$1.60 |

### Blue Vouchers

| Band | Fee |
|---|---|
| N$0 – N$500 | N$12.50 |
| N$501 – N$2,000 | N$18.00 |
| N$2,001 – N$4,000 | N$34.50 |
| N$4,001 – N$5,000 | N$42.00 |

### Penalties and referrals (2025)

| Item | Fee |
|---|---|
| Dishonour / failed debit order | 1.50% of value, min N$46.00, max N$200.00 |
| Unauthorised overdraft | N$335.00 (Classic / Achiever tables) |
| Referral fee | N$325.00 |
| Unpaid debit order (poster penalty band) | 1.50% of value, min N$44.00, max N$200.00 |

### Exchange control and international (poster highlights)

| Item | Fee |
|---|---|
| Normal exchange-control application | Min N$982.81 |
| Urgent application | N$1,618.00 |
| Application to submit information only (BoN request) | N$690.68 |
| POS local / international | N$5.00 / N$5.00 + 3.00% of value |
| Online purchases | N$5.00 + 3.00% of value |

Full wide poster layout remains archived under source_consumed for curators. Customer answers should use the tidy tables above or the matching product brochure section in Products.

## GAPs

- Exact cut-off times for EFT / RTGS batches: Documented-gap in this pack.
- Live Namclear / IPS connectivity: not claimed.
- Business turnover-tier cash deposit exceptions on poster: quote poster cell or hand off to business desk.

### Standing orders, stop payments, confirmations (ops view)

| Item | Fee | Notes |
|---|---|---|
| Standing order establishment | Free (Basic Blue) / N$32.00 (Classic/Achiever) | Brochure |
| Standing order basic charge | Free (Basic Blue) / N$16.50 (Classic/Achiever) | Brochure |
| Stop payment | N$160.00 | Poster / brochure |
| Bank confirmation letter | N$25.00 | Brochure |
| Deposit book triplicate large | N$495.00 | Brochure |
| Photocopies | Free (poster) | Poster various-fees column |
| Auditor's certificates / telephone charges | N$890.00 (poster cell) | Confirm with poster if disputed |
| Fax charges | Free / N$8.00 per page (poster) | Poster |

### Advances, home loan, and VAF (poster highlights for ops queries)

| Item | Fee |
|---|---|
| Home loan origination | 0.27% of value, min N$1,750.00, max N$5,950.00 including valuation |
| Property guarantees | N$1,800.00 |
| Bond cancellation first bond | N$1,900.00 |
| Fee per further bond | N$950.00 |
| Law fee | N$400.00 |
| Property re-evaluation | N$1,750.00 |
| Monthly administration fee (home loan poster cell) | N$80.00 |
| Further advances | N$650.00 |
| VAF documentation fees | 1.50% of value, min N$4,500.00, max N$11,850.00 |
| Hire purchase installment fee / service fees | N$330.00 / Free |
| Overdraft annual review of facility | 1.65% of facility, min N$3,500.00 |
| Overdraft commitment fees | Free |
| Overdraft penalty interest / reminders | 3.00% / N$335.00 referral fee (poster cell) |

### Safe custody and collections (poster)

| Item | Fee |
|---|---|
| Sealed bags / deed boxes | N$750.00 p.a. |
| Access fee | N$95.00 |
| Open custody (lodgement) | N$450.00 p.a. |
| Collections letters / reminders | Free / Free |

### Worked settlement examples (sandbox)

| Customer intent | Buffr rail | Fee quote source |
|---|---|---|
| Pay another SB customer | On-us `/bank/SB/payments` | Inter-account or own-bank electronic line on brochure |
| Pay other Namibian bank | EnCR/EnDo synthetic via `/pis` | Other-bank electronic payment line |
| Instant retail payment | INSTANT via `/ips` | Same fee quote rules; rail is synthetic |
| Card purchase dispute | Not a PIS rail | Finance And Risk + card brochure |

## Example questions

- What synthetic rails does Buffr expose for SB payments?
- What is Classic monthly management in 2025?
- Own ATM versus other-bank ATM cash fees?
- Blue Voucher fee for N$750?
- Are EnCR payments live Namclear?
- Home-loan origination fee on the 2025 poster?
- Stop-payment fee?
- Safe-custody annual fee for deed boxes?


## Customer Billing appendix — Basic Blue reprint

Basic Blue is the free-monthly entry product. Ops agents quote these lines when the customer holds Basic Blue:

| Item | Fee |
|---|---|
| Monthly management | Free |
| Own ATM after three free | N$2.70 per N$100 min N$13.50 |
| Other-bank ATM | N$7.20 + N$13.70 per N$500 max N$35 |
| Local debit swipe | N$5.00 |
| Own-bank electronic payment | Free |
| Other-bank electronic payment | N$13.00 |
| Internal / external debit order | Free / Free |
| Card replacement | N$202.50 |
| Stop payment | N$160.00 |
| Blue Voucher bands | N$12.50 / N$18.00 / N$34.50 / N$42.00 |

## Customer Billing appendix — Classic reprint

| Item | Fee |
|---|---|
| Monthly management | N$65.50 |
| Own ATM | N$2.70 per N$100 min N$13.50 |
| Branch cash withdrawal | N$4.50 per N$100 min N$100 |
| Local debit swipe | N$5.00 |
| Electronic account payment | N$13.00 |
| Inter-account transfer | N$5.50 |
| Internal / external debit order | N$12.00 / N$32.00 |
| Standing order establishment / basic | N$32.00 / N$16.50 |
| Dishonour | 1.50% min N$46 max N$200 |
| Unauthorised overdraft / referral | Quote brochure row in front of you (N$335 / N$325 on Achiever; Classic penalty rows vary) |

## Customer Billing appendix — Achiever reprint

| Item | Bundled | PAYT |
|---|---|---|
| Monthly management | N$169.00 | N$76.50 |
| Local debit swipe | Free | N$5.00 |
| Electronic account payment | Free | N$13.00 |
| Inter-account transfer | Free | N$5.50 |
| MTC prepaid/postpaid digital | Free | N$2.60 |
| TV subscription digital | Free | N$2.60 |
| Electricity digital | Free | Free |

## Clearing FAQ

| Question | Answer |
|---|---|
| Is Namclear live? | No. Sandbox EnCR/EnDo are synthetic. |
| Is IPS live? | No. INSTANT alias is synthetic. |
| Can I quote live SB ledger balances? | Only seeded sandbox balances via AIS / bank APIs. |
| Same-day cut-off? | Documented-gap in this pack. |


## Digi Youth billing reprint (ops)

| Item | Fee |
|---|---|
| Monthly management | Free |
| Min balance | N$20.00 |
| Own ATM cash | N$8.20 per withdrawal |
| Local debit swipe | Free |
| Other-bank e-payment | N$13.00 |
| Internal / external debit order | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 |
| MyUpdates | Free |

## Blue Voucher ops examples

| Send amount | Fee |
|---|---|
| N$200 | N$12.50 |
| N$750 | N$18.00 |
| N$2,500 | N$34.50 |
| N$4,500 | N$42.00 |

## SADC-RTGS reminder

CMA outwards SADC-RTGS: N$20.00 below N$1m; N$30.00 between N$1m and N$5m on brochure tables. Sandbox does not operate live RTGS.

## Customer Billing appendix — Pioneer Student

| Item | Fee |
|---|---|
| Monthly management | N$10.50 |
| Own ATM cash | N$8.20 per withdrawal |
| Local / international debit swipe | Free / Free |
| Inter-account transfer (digital / ATM) | Free |
| Electronic account payment | N$13.00 |
| Prepaid airtime / electricity / TV / rates | Free / Free / Free / Free |
| Internal / external debit order | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 per item |
| Card replacement | N$202.50 |
| Stop payment | N$160.00 |
| Blue Voucher bands | N$12.50 / N$18.00 / N$34.50 / N$42.00 |

## Customer Billing appendix — Senior Transact

| Item | Fee |
|---|---|
| Monthly management | Free |
| Branch cash | 2 free per month, thereafter N$4.50 per N$100 min N$100 |
| Own ATM cash | 2 free per month, thereafter N$2.70 per N$100 min N$13.50 |
| Local debit swipe | Free |
| International debit swipe | N$5.00 + 3% of value |
| Standing order establishment / basic | N$10.00 / N$10.00 |
| Prepaid airtime / TV (digital) | N$2.50 / N$2.50 |
| Internal / external debit order | N$10.00 / N$10.00 |
| Unauthorised overdraft | N$335.00 per item |

## Customer Billing appendix — Savings (PlusPlan / Pure Save)

| Item | PlusPlan | Pure Save |
|---|---|---|
| Monthly management | N$53.25 | N$25.00 |
| Minimum balance | N$50.00 | N$50.00 |
| Own ATM cash | N$2.70 per N$100 min N$13.50 | Same |
| Electronic account payment | N$13.00 | N$13.00 |
| Internal / external debit order | N$12.00 / N$32.00 | Same |
| Card replacement | N$202.50 | N$202.50 |
| Unauthorised overdraft | N$335.00 per item | Same |
| Blue Voucher (savings extract) | N$0–N$500 N$12.50; N$501–N$1,000 N$18.00; N$2,001–N$4,000 N$34.50 | Same |

Savings extract does not print the N$4,001–N$5,000 band — do not invent it from transactional brochures when quoting Savings Blue Voucher.

## Customer Billing appendix — Business Current

| Item | Fee |
|---|---|
| Minimum monthly service fee | N$210.00 |
| Cash deposit at branch counter | N$14.00 + 3.84% of value |
| Branch cash withdrawal | N$4.50 per N$100 min N$100 |
| Own ATM cash | N$2.70 per N$100 min N$13.50 |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500 max N$35 |
| International ATM cash | N$62.50 + 3.20% of amount |
| Local / international debit swipe | N$5.00 / N$5.00 + 3.00% |
| Electronic account payment | N$14.65 |
| Inter-account transfer | N$5.50 |
| Internal / external debit order | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 per item |
| Overdraft initiation fee | 1.65% of value, min N$3,600.00 |
| Dishonour | 1.50% min N$46 max N$200 |
| Deposit book small / duplicate large / triplicate large | N$314.00 / N$440.00 / N$495.00 |
| ATM card replacement | N$202.50 |
| Stop payment | N$160.00 |
| Enterprise Direct call centre | 92860 / 92510; toll-free 08000 28000 |

## Customer Billing appendix — Prestige Banking

| Item | Bundled | PAYT |
|---|---|---|
| Monthly management | N$246.00 | N$93.00 |
| Local debit swipe | Free | N$5.00 |
| Electronic account payment | Free | N$13.00 |
| Inter-account transfer | Free | N$5.50 |
| MTC prepaid/postpaid digital | Free | N$2.50 |
| TV subscription digital | Free | N$2.50 |
| Electricity digital | Free | Free |
| Internal / external debit order | Free / Free | N$12.00 / N$32.00 |
| Unauthorised overdraft | N$335.00 per item | Same |
| Monthly overdraft administration | N$103.00 | N$103.00 |
| Referral fee | N$325.00 | N$325.00 |
| Card replacement | N$202.50 | N$202.50 |

Brochure header text also mentions a PAYT monthly fee of N$94.00 while the fee table cell is N$93.00 — quote the table cell and flag the header conflict as Documented-gap if the customer challenges it. Prestige Blue Voucher row in the extract is OCR-garbled — do not invent Prestige voucher bands; use transactional brochure bands only when the customer holds a transactional product that prints them cleanly.

Prestige bundled insurance caps published on brochure: death / physical impairment 3× net monthly salary capped at N$114,000; funeral lump sum N$20,000 — underwriting detail Documented-gap.

## Customer Billing appendix — Credit Card (effective 1 February 2025)

| Card | Principal monthly | Secondary monthly |
|---|---|---|
| Private | N$89.50 | N$18.00 |
| Silver | N$39.00 | N$18.00 |
| Gold | N$47.50 | N$18.00 |
| Corporate | N$52.50 | — |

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
| Declined transaction | Free |
| Balance enquiry at ATM | Free |
| Temporary increases | Free |
| Lost card protection / funeral cover / travel insurance (trips up to 90 days) | Free / Free / Free |
| Credit protection plan | N$3.00 per N$1,000.00 |

Brochure note: up to 55 days interest-free on purchases if balance paid in full; ATM cash attracts interest from day one.

## Named Current Account brochure (ops)

A separate 2025 Current Account brochure publishes three columns including Business Current (N$210.00 minimum monthly) alongside personal columns with Free monthly service fee and 3 free own-ATM withdrawals on one personal column. When the customer says only "current account", ask which brochure product they hold before quoting Classic N$65.50.

