---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
supersedes: "[]"
doc_id: bw_bian_sd_accounts
tier: tier_a_products
audience: personal
topic_code: products_personal
bian_business_area: Sales & Service
bian_service_domain: Accounts
handoff: Contact Centre 061 299 1200 or nearest branch
surface_id:
  - surface.knowledge_answer
  - surface.balance_card
source_note: Curated BIAN Accounts domain hub synthesised from Bank Windhoek personal account product pages
crawled_at: 2026-11-08
currency_code: NAD
legal_basis: ETA_4_2019
chunk_hint: heading; FAQ Q+A together; tables whole; 300-500 tokens
embed: false
source_files:
  - personal_pages_personal_bank_current_ordinary_current_aspx.md
  - personal_pages_selekt_gold_current_account_aspx.md
  - personal_pages_selekt_platinum_current_account_aspx.md
  - personal_pages_selekt_red_current_account_aspx.md
  - personal_pages_personal_bank_transactional_easy_save_aspx.md
  - personal_pages_personal_bank_current_default_aspx.md
  - personal_pages_personal_bank_current_aspx.md
  - 10_fees_legal.md
curated: true
draft_fold_into: bian/ba_products.md
---
# Accounts (Bank Windhoek) — DRAFT (fold into ba_products.md)

Internal BIAN service domain: Accounts. Customers hear product names only.

This hub catalogues personal transactional and current accounts published by Bank Windhoek.
Subdomain detail (Balance, Account Details, and per-product packs) lives in sibling `sd_accounts__*.md` files as they are curated.
Fee amounts for account management and cards come from the Fees and Charges poster dated 25 June 2026 (`10_fees_legal.md`) — prefer the current fee column.

## What the assistant may do

- Explain which personal account fits a published eligibility band.
- List published features, opening documents, and where to apply (branch / Apply flows).
- Point at fee facts from the current fees corpus.
- For balances in the consumer app: use `surface.balance_card` with subject-bound reads — never invent balances.

## What the assistant must not do

- Invent income thresholds, fees, or funeral/life cover amounts.
- Open or operate a business or CIB account inside the consumer money path.
- Treat account knowledge as permission to commit payments.

## Personal account catalogue (published bands)

| Product | Who it is for (published) | Card / access highlights | Opening notes (published) |
|---|---|---|---|
| Ordinary Current Account | Earn a minimum of N$60 000 per year | Visa Debit Card; cellphone banking, Mobile App, Internet Banking; AlertMe; funeral cover N$15 000 (conditions apply) | Namibian ID or valid passport; proof of income (latest payslip); proof of residence (municipal account not older than 6 months) |
| Selekt Gold Current Account | Age 18+; minimum monthly income N$15 000 | Visa Gold Debit Card; debit-order switching support; loan facility access; legal access cover up to N$30 000; life and funeral cover N$50 000 for account holder (as published) | Namibian ID or valid passport; N$100 opening deposit |
| Selekt Platinum | Individuals who earn N$850 000 per annum or more | Premium Selekt offering (detail in subdomain pack) | See Selekt Platinum product page when curating subdomain |
| Selekt Gold Offering (band note) | Individuals who earn from N$180 000.00 per year (catalogue note on Ordinary page) | Align with Selekt Gold product page when numbers differ — prefer the dedicated Selekt Gold page | Prefer dedicated product page |
| Selekt Red | Anyone 18 years and older (transactional catalogue) | Detail in subdomain pack | See Selekt Red page |
| EasySave Basic Bank Account | Low or irregular income; maximum N$30 300 per annum; older than 16 | Visa Debit Card; no monthly service fees; no cash deposit fees; first three Bank Windhoek ATM cash withdrawals free; first three cardless withdrawals free; life cover N$7 500 (conditions apply) | Namibian ID / valid passport / Namibian Refugee Identity Document / Valid Voters Card; minimum N$20 opening deposit |
| Solo Account | 18 years and younger (transactional catalogue) | Detail in subdomain pack | See Solo product page |
| Vibe Account | Full-time or part-time student at a tertiary institution | Detail in subdomain pack | See Vibe product page |
| SeniorSave Account | 55 years and older | Detail in subdomain pack | See SeniorSave product page |
| Women in Business Current Account | Women who own a business | Business-leaning current account | Guide + business desk / branch handoff for operation |

## Related BIAN neighbours

| Neighbour domain | Use when |
|---|---|
| Balance | Customer asks “what is my balance” in-app |
| Account Details | Opening packs, statements, account particulars |
| Card Management | Debit/credit card product depth |
| Channel Management | Mobile App / Internet Banking / cellphone banking how-to |
| Notice Management; Deposit Withdrawal | Call, notice, fixed, special savings |
| Product Management | Exact fee figures |
| Business Banking / Corporate Banking | Non-personal accounts — explain then hand off |

## Account management fees (current poster highlights)

Prefer full tables in `10_fees_legal.md`. Highlights:

| Item | Current fee (NAD) |
|---|---|
| Account management — Current | N$104.00 |
| Selekt Gold (account management, poster) | N$132.50 |
| Visa Debit Card purchase | N$5.75 |
| Other-bank ATM balance enquiry | N$1.60 |

EasySave publishes no monthly service fees and no cash deposit fees on its product page — do not overwrite that with Current account management fees.

## Handoff

- Personal account support: Contact Centre 061 299 1200 or nearest branch.
- Business or Women-in-Business operational needs beyond published facts: business desk / branch.
- Opening still requires branch document checks even when the customer starts online.

## Curated subdomain checklist (this domain)

- [ ] `sd_accounts__balance.md`
- [ ] `sd_accounts__account_details.md`
- [x] `sd_accounts__ordinary_current.md`
- [ ] `sd_accounts__selekt.md`
- [ ] `sd_accounts__easysave_solo_vibe_senior.md`

## Example questions this hub must support

1. “I earn about N$70 000 a year — which current account is aimed at me?”
2. “What do I bring to open an Ordinary Current Account?”
3. “Does EasySave charge a monthly service fee?”
