---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_bian_ba_business_development
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Business Development
bian_service_domain: Product Management; Channel Management; Marketing And Development
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from 2025 Bank Charges Poster and 2025 pricing brochures. Not a CBS.
source_files:
  - source_consumed/pricing/bank_charges_poster_2025.md
  - source_consumed/pricing/basic_blue_account_2025.md
  - source_consumed/pricing/classic_account_2025.md
  - source_consumed/pricing/achiever_banking_2025.md
  - source_consumed/pricing/digi_youth_2025.md
  - source_consumed/pricing/pioneer_account_2025.md
  - source_consumed/pricing/senior_transact_2025.md
  - source_consumed/pricing/prestige_banking_2025.md
  - source_consumed/pricing/private_banking_2025.md
  - source_consumed/pricing/business_banking_2025.md
  - source_consumed/channels/paypulse_what_it_can_do.md
  - source_consumed/channels/branches_and_service_centres_2024.md
last_reviewed: 2026-11-09
embed: false
---

# Business Development — Standard Bank Namibia

BIAN Business Area: Business Development. Customers hear product, channel and campaign names only.

Scope: product directory, fee-authority narrative, branch and digital network, and marketing facts that are crawl-backed. Detailed product rules and fee tables live in Products. Channel mechanics live in Channels. Corporate ownership and licence facts live in Business Management.

## Product Management

### Fee authority and how to use it

Authoritative schedules for individuals:

- 2025 Bank Charges Poster (cross-cutting ATM, card, debit-order, Blue Voucher, FX and penalty bands).
- Matching 2025 product pricing brochures (Basic Blue, Classic, Achiever, Digi Youth, Pioneer, Senior Transact, Current, Savings, Credit Card, Prestige, Private, Business).

When a product page and the poster disagree on a shared line, cite both and prefer the brochure for product-specific monthly management fees; prefer the poster for shared ATM and penalty bands. Do not invent NAD amounts. Business and corporate desks may quote different schedules — hand off when unpublished here.

Directory fee highlights (2025 published):

| Item | Published fee |
|---|---|
| Classic monthly management (Pay-As-You-Transact) | N$65.50 |
| Achiever monthly management — bundled / PAYT | N$169.00 / N$76.50 |
| Basic Blue monthly management | Free |
| Debit card purchase (local) — Classic PAYT | N$5.00 |
| Debit card purchase (local) — Achiever bundled | Free |
| Own-ATM cash withdrawal (standard band) | N$2.70 per N$100, min N$13.50 |
| Other-bank ATM cash withdrawal | N$7.20 + N$13.70 per N$500, max N$35.00 |
| Card replacement | N$202.50 |
| Stop payment | N$160.00 |
| Blue Voucher N$0–N$500 / N$501–N$2,000 / N$2,001–N$4,000 / N$4,001–N$5,000 | N$12.50 / N$18.00 / N$34.50 / N$42.00 |
| Online Banking / App / Cellphone Banking subscription | Free |

Full tables: Products and Operations.

### Product Directory

#### Personal banking

| Family | Products | Headline fact | Handoff |
|---|---|---|---|
| Transactional | Basic Blue, Classic, Achiever, Digi Youth, Pioneer, Senior Transact, Current | Classic is the mass PAYT current account (N$65.50 monthly). Achiever offers bundled N$169.00 or PAYT N$76.50. Basic Blue has free monthly management. | Branch / digital apply. Detail in Products |
| Savings and deposits | Savings, Fixed Deposit (seeded) | Savings brochure 2025; deposit rates Documented-gap unless published in pack | Branch |
| Cards | Credit Card | 2025 credit-card brochure; Silver/Gold/Private monthly account fees on poster | Cards desk |
| Premium | Prestige, Private | Brochures exist; runtime Documented-gap in sandbox | Private desk |
| Youth / senior | Digi Youth, Pioneer, Senior Transact | Dedicated 2025 brochures | Branch |

#### Business and wallet

| Family | Products | Headline fact | Handoff |
|---|---|---|---|
| Business | Business Banking brochure products | 2025 Business Banking pricing brochure | Business Online / branch |
| Wallet | PayPulse | No Standard Bank account required to register; USSD `*140*6626#` | Channels / PayPulse digital file |

Sandbox seeded names must match seed.ts for institution_code=SB. Unpublished seed aliases are Documented-gap.

## Channel Management

| Channel | Customer use | Sandbox note |
|---|---|---|
| Internet Banking | Everyday personal payments and transfers | Not hosted in sandbox |
| Standard Bank Namibia App | Same as IB on mobile | Not hosted |
| Cellphone Banking | USSD / handset banking | Not hosted |
| Business Online | Business transactions | Not hosted |
| FX Banking portal | FX customers | Not hosted |
| ATM / Autobank | Cash, balance, Blue Voucher | Locator beyond published directory extract is Documented-gap |
| Branch / Service Centre | Open accounts, cash, advice | Examples: Ausspannplatz 82672 (061 294 9500); Maerua Mall 86872 (061 417 900); Grove Mall 87472 (061 294 4712) |
| PayPulse | Wallet send, bills, airtime, electricity, parking, merchant pay | Digital analogue file; Documented-gap live wallet |
| Open banking (Buffr) | AIS / PIS / CoF / CoP | institution_code=SB on shared rails |

## Marketing And Development

Campaign and award copy without an embedded 2025 fee table must not invent prices. Product flyers are folded into Products. PayPulse marketing claims (send to any mobile in Namibia, link up to three cards from any bank, Blue Voucher ATM withdraw) are restated in Channels with the published how-to — not as fee authority.

### Network depth (summary)

Channels holds the full points-of-representation tables (Central, North-West, Coastal, North-Eastern, Southern, Central North). Business Development only needs the routing facts: mall service centres exist (Grove Mall, Maerua Mall), northern hubs include Ondangwa / Oshakati / Ongwediva, coastal hubs Swakopmund / Walvis Bay, north-east Rundu / Katima Mulilo, south Keetmanshoop / Luderitz / Mariental.

### Pricing narrative (2025)

Standard Bank Namibia publishes a Bank Charges Poster plus per-product pricing guides for 2025. The mass story for retail is Pay-As-You-Transact on Classic (N$65.50 monthly) versus Achiever bundled electronic banking (N$169.00) versus Basic Blue free monthly management. Blue Voucher and ATM bands are shared across accounts on the poster. PayPulse extends reach to customers without an SB account.

### Campaign hygiene

If a campaign promises "free X" without a matching 2025 brochure line, treat the campaign as marketing and the brochure as fee authority. Do not invent competition prizes or draw dates.

## Example questions

- Which personal accounts does Standard Bank Namibia publish for 2025?
- What is Classic versus Achiever monthly management?
- Where do Blue Voucher send bands live?
- Is PayPulse a seeded ASPSP account product?
- Which branch codes serve Windhoek malls?
- Does Standard Bank have a presence in Rundu?
- What is the 2025 pricing story for mass retail?


## Product Management — depth notes

Retail ladder for 2025 conversations:

1. Basic Blue — free monthly, three free own-ATM withdrawals, local swipe N$5.00.
2. Classic — N$65.50 monthly PAYT workhorse.
3. Achiever — N$169.00 bundled electronic value or N$76.50 PAYT.
4. Digi Youth — free monthly, N$20 min balance, flat N$8.20 own-ATM, free local swipe.
5. Pioneer / Senior Transact — brochure-specific.
6. Prestige / Private — brochure exists; sandbox Documented-gap.
7. Business Banking — business brochure.
8. PayPulse — wallet without SB account.

## Channel Management — depth notes

Digital first: IB, App, Cellphone Banking (all Free subscription on 2025 brochures). Cash and advice: branch / service centre network tables in Channels. Wallet: PayPulse USSD `*140*6626#`. Open banking: Buffr rails with institution_code=SB.

## Marketing And Development — depth notes

Use brochure and poster as fee authority over campaign slogans. Achiever brochure includes embedded cover marketing (funeral lump sum N$10,000 example) — treat as published benefit summary, not underwriting advice. Awards and news triage: Documented-gap unless a specific award line is added later with a source_consumed cite.


## Directory handoff table (expanded)

| Ask | Answer home |
|---|---|
| Account fees | Products |
| ATM / PayPulse how-to | Channels |
| Payment rails / billing | Operations |
| Fraud / lost card | Finance And Risk |
| Sales choice / care | Customers |
| Licence / ownership / results | Business Management |
| HR / careers | Resource Management (out of scope stub) |

## 2025 brochure inventory (curators)

Brochures folded into Products: Basic Blue, Classic, Achiever, Digi Youth, Pioneer, Senior Transact, Current, Savings, Credit Card, Prestige, Private, Business. Poster: Bank Charges 2025. Channels: PayPulse guides + points of representation. All live under source_consumed — bodies stay text-only.

## Product Management — monthly directory

| Product | Monthly management (2025 brochure) |
|---|---|
| Basic Blue | Free |
| Digi Youth | Free |
| Senior Transact | Free |
| Pioneer Student | N$10.50 |
| Classic | N$65.50 |
| Achiever PAYT / Bundled | N$76.50 / N$169.00 |
| Prestige PAYT / Bundled | N$93.00 / N$246.00 |
| Savings Pure Save / PlusPlan | N$25.00 / N$53.25 |
| Business Current | N$210.00 minimum |
| Credit Card Silver / Gold / Private / Corporate principal | N$39.00 / N$47.50 / N$89.50 / N$52.50 |

## Marketing benefit caps (published, not underwriting)

| Product | Published cap |
|---|---|
| Achiever bundled | Funeral lump sum N$10,000 |
| Prestige bundled | Death / impairment 3× net monthly salary capped N$114,000; funeral N$20,000 |

## Channel Management — codes

| Channel | Published |
|---|---|
| PayPulse USSD | *140*6626# |
| Call centre | 92860; toll-free 08000 28000 |
| Lost card / fraud | 061 294 2136 |
| Enterprise Direct | 92860 / 92510 |

## Example questions (more)

- Prestige bundled monthly fee?
- Credit card Gold principal monthly?
- Achiever funeral lump sum on brochure?
- PayPulse USSD code?

