---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_bian_ba_products
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Products
bian_service_domain: Current Account; Deposit; Card; G2P; Investment
institution: NamPost
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Self-contained Buffr Sandbox BIAN BA pack. Facts copied from cited crawl/brochure text. Not a CBS. Not licensed advice.
source_files:
  - source_consumed/pricing/financial_services_fees_2025_2026.md
  - source_consumed/research/soe_service_landscape.md
  - source_consumed/products/smartcards.md
  - source_consumed/products/investment_products.md
  - source_consumed/products/interest_rates.md
  - source_consumed/products/funeral_cover.md
  - source_consumed/products/money_orders.md
  - source_consumed/channels/internet_banking_mobile_app.md
  - source_consumed/channels/banking_details.md
  - source_consumed/channels/social_cash_grant.md
  - source_consumed/customers/faq.md
  - source_consumed/products/treasury.md
  - source_consumed/products/about_financial_services.md
  - source_consumed/channels/third_party_payments.md
  - source_consumed/MANIFEST.md
  - source_consumed/products/insurance_offerings_hub_teaser.md
last_reviewed: 2026-11-09
embed: false
---


# Products — NamPost

Self-contained postal-bank product pack for Buffr Sandbox (`institution_code=NAMPOST`). Mail and courier tariffs are **Documented-gap** in this banking ASPSP pack — do not treat postal price lists as seeded banking products.

## Fee authority

Newest published schedule: **Financial Services Fees 2025/26**. Full fee table embedded below. Do not invent NAD amounts.

## FINANCIAL SERVICES FEES 2025/26

| Transaction Description | Fee |
|---|---|
| Call Account | |
| First N$2000 Cash Deposit Per Month | No Charge |
| Cash Deposit Fee ( > N$2000) | N$1.78/100 max N$3,450 |
| Investment Statement Fee Other Than Normal Monthly | N$1 per page |
| Premature Investment Withdrawal Penalty Fee | 1.15% on Withdrawal Amount |
| Swift Payments | |
| Outward Payments | Min of N$300 and maximum of N$760 |
| Inward Payments | Min of N$300 and maximum of N$760 |
| SmartCards — Card Fees | |
| First Issue Of Card | Free |
| Lost/Damaged Card Admin Fee | N$155.00 |
| Closing Of Accounts | |
| All Card Accounts | Free |
| Account Closures - Estate | N$140.00 |
| Management Fee (Monthly) | |
| Traderoot Monthly Fee | N$26.00 |
| Unmigrated SAP Monthly Management Fee | N$37.45 |
| Service Fee - Monthly | N$3.50 |
| Statement (Other than Normal) | N$1 per page |
| Cash Deposit Fees — Individuals | |
| Cash Deposit Fee ( N$1 - N$1000) | N$0.80/N$100 |
| Cash Deposit Fee ( N$1000 - More) | N$1.58/N$100 max N$3,450 |
| Cash Deposit Fees — Business Accounts | |
| Cash Deposit Fee | N$2.14/N$100 max N$5,750 |
| Cash Withdrawal Fees | |
| Cash Withdrawal Fee (In Branch) | 2.45% of amount with a min. of N$21.36 and max of N$400 |
| Other Services | |
| Internal Debit Order | N$13.86 |
| Stop Orders | N$13.25 |
| Debit Orders | N$27.71 |
| NamPost Account To NamPost Account | |
| Internal Account Payment | N$15.28 |
| 3rd Party Account Payments at NamPost Branches | N$27.70 |
| (includes transfers from NamPost Investment Accounts to other commercial bank accounts for interest payments and other EFT transfers) | |
| Transfers | |
| Transfer between Savings and Transactional Accounts | N$4.00 |
| Transfer between Transactional and Savings Accounts | no fee |
| Sale Transaction Fee | |
| Transaction Fee on Sales (POS/SWIPE) | N$6.15 |
| CashBack Transactions | N$6.00 |
| Enquiries | |
| Balance Enquiry at NamPost Branches | N$1.61 |
| Mini Statement at NamPost Branches | N$1.61 |
| Bank Confirmation Letter Business | N$10.70 |
| Bank Confirmation Letter Individual | N$5.35 |
| ATM Transactions | |
| Withdrawal at other bank's ATM | N$7.20 plus N$13.70 per N$500 with a maximum of N$35 |
| Beneficiary Payments (Digital Channels) | |
| Registration | free |
| Monthly fee | free / N$10.17 (as published on schedule row) |
| Non-Financial Transactions | |
| Balance enquiry at other bank's ATM | N$1.60 |
| Wage Fee | |
| Processing fee (Salary and Others) | N$25.52 |
| Pensioners | N$17.50 |


## Sandbox seeded catalogue

| Product | Category | Fidelity | Note |
|---|---|---|---|
| SmartCard Savings | TRANSACTIONAL | Seeded | Core SmartCard transactional account (911/922 numbering on live NamPost) |
| Call Account | SAVINGS | Seeded | Call / access savings |
| SmartSaver | SAVINGS | Seeded | Savings pocket style product in seed |
| Fixed Deposit | FIXED_DEPOSIT | Seeded | Fixed term deposit |
| Social Grant Disbursement Account | G2P_DISBURSEMENT | Seeded (thin) | Account category only — MoF grant ops Documented-gap |

**Not seeded (Documented-gap / explicit exclusion):** personal loans, home loans, vehicle finance, credit cards, forex, PostFin credit, business credit. NamPost research landscape notes no credit-licence posture for the sandbox pack.

## Consumer Banking

### Current Account — SmartCard Savings

SmartCard is NamPost Savings Bank’s primary transactional product. Published account numbers for SmartCard start with **911** or **922**. NamPost participates on **NAMPAY** with universal branch / sort code **886-000**.

#### Eligibility / documents (published)

**Individual**
- Namibian Identity Document, or
- Drivers licence together with the Namibian Birth Certificate, or
- Passport (if the customer is a foreigner).

**Minor**
- Full birth certificate of the minor, and
- Parent’s Namibian Identity Document, or
- Legal guardian’s Namibian Identity Document and letter from the Magistrate’s courts of Namibia appointing the person as legal guardian.

**Business**
- Namibian IDs of all Members, Directors, etc.
- Namibian IDs of all Authorised Signatories if they are not members/directors.
- Registration documents of the business with the Ministry of Industrialization, Trade and SME Development stamp, or a receipt from the Ministry.
- Other entities need to provide a resolution letter.

#### Card fees (from FS Fees 2025/26)

- First issue of card: Free
- Lost/damaged card admin fee: N$155.00
- Closing all card accounts: Free
- Account closures — estate: N$140.00
- Service fee — monthly: N$3.50
- Traderoot monthly fee: N$26.00
- Unmigrated SAP monthly management fee: N$37.45

#### Transaction highlights for SmartCard holders

- Cash deposit individuals N$1–N$1000: N$0.80 per N$100
- Cash deposit individuals N$1000+: N$1.58 per N$100 (max N$3,450)
- Cash withdrawal in branch: 2.45% (min N$21.36, max N$400)
- POS/SWIPE sales fee: N$6.15
- CashBack: N$6.00
- Balance enquiry / mini statement at NamPost branches: N$1.61 each
- Transfer Savings → Transactional: N$4.00; Transactional → Savings: no fee
- Internal NamPost account payment: N$15.28
- 3rd party account payments at NamPost branches: N$27.70

### Cards — SmartCard debit (authorization)

Sandbox `/card` supports authorization/capture simulation. Card **issuance lifecycle** (plastic production, PIN mailer, reissue workflow beyond the published lost-card fee) is Documented-gap. About Financial Services publishes VISA SmartCard Savings Account framing with finger-print biometric access at Post Offices or PIN withdrawal at any ATM countrywide — biometric enrolment and ATM network ops stay Documented-gap.

## Treasury (published; Documented-gap wholesale)

Namibia Post Limited is an authorized deposit-taking institution under the Posts and Telecommunications Companies Establishment Act, Act 17 of 1992. Published treasury page states deposits carry an explicit government guarantee and retail deposits are tax-free, with call and short-notice corporate investment products. Wholesale treasury / funding lines are landscape FS-07 Documented-gap — do not simulate NamPost EXCO treasury books in sandbox.

### Loans and Deposits

#### Call Account (Seeded)

Published product facts:
- Minimum investment amount of N$500.00
- No fixed period
- Additional deposit of N$100.00 and more can be made
- Funds can be accessed at any given time

Call Account fee lines (FS Fees 2025/26):
- First N$2000 cash deposit per month: No Charge
- Cash deposit fee (> N$2000): N$1.78/100 max N$3,450
- Investment statement fee other than normal monthly: N$1 per page
- Premature investment withdrawal penalty: 1.15% on withdrawal amount

Published interest (annual): 1.53% (N$0–99,999) / 1.57% (N$100,000–499,999).

#### 32 Day notice account (published; map to savings family)

- Minimum N$500.00
- Subject to 32 Day notice to obtain funds
- Invest for an indefinite period
- Additional deposits of N$100+ during the month
- Account adjusted after 32 days should interest rates change
- Published interest: 2.70% / 2.98% by balance band

#### 60 Day Notice Account (published)

- Indefinite period subject to 60 Day notice
- Additional deposits allowed as published
- Published interest: 3.00% / 3.38% by balance band

#### Fixed Deposit / Fixed Term Deposit (Seeded as Fixed Deposit)

- Minimum N$500.00; additional deposits of N$500.00 or more
- Term table 3–36 months with monthly vs maturity payout rates (see rates section)
- Premature withdrawal penalty from fee schedule: 1.15% on withdrawal amount

#### SmartSaver (Seeded)

Sandbox seed name for a savings pocket–style product. Live NamPost digital copy refers to moving funds to **Savings Pockets** via EFT / MyNamPost. Use Call / notice / FTD published facts for pricing depth; do not invent a separate SmartSaver tariff.

#### SAVE-AS-YOU-EARN / Flexi SAYE (published; not separately seeded)

See rates section. Useful for RAG answers; sandbox seed does not list SAYE as its own product row.

#### Social Grant Disbursement Account (Seeded thin)

Published Social Cash Grant programme (Ministry of Finance partnership):
- Aid for pensioners, persons with disabilities, and caregivers of vulnerable children
- Paid at post offices nationwide or via mobile payment teams in remote communities
- Beneficiaries informed by radio, SMS, and community notices

Sandbox fidelity: **account category only**. MoF grant scheduling, mobile-team routing, and cash logistics remain Documented-gap.

### Insurance — Funeral cover (Documented-gap product; published facts)

All SmartCard holders may apply for funeral cover at a Post Office with SmartCard account number. Applicants must have a NamPost SmartCard and be under age 70. Once cover is taken the SmartCard must be used at least once a month. Not automatic on SmartCard open — application form required. No medical test required (FAQ).

**Prefer funeral product detail page** for current premiums:

| Cover | Premium |
|---|---|
| Account Holder N$5,000 | N$10.99 |
| Family N$5,000 (holder + spouse/partner) | N$20.88 |
| Family N$5,000 (holder + spouse/partner + up to 5 children) | N$26.37 |
| Family N$5,000 (holder + up to 5 children) | N$16.48 |
| Account Holder N$10,000 | N$21.98 |
| Family N$10,000 (holder + spouse/partner) | N$41.76 |
| Family N$10,000 (holder + spouse/partner + up to 5 children) | N$52.73 |
| Family N$10,000 (holder + up to 5 children) | N$32.96 |

**Conflicts (do not merge silently):** Insurance hub teaser says N$9.99/month; FAQ says only current cover is N$4,000 effective 1 Dec 2012 at N$9.99. Quote detail-page tiers for current product answers; flag hub/FAQ as conflicting or stale. FAQ also says only the SmartCard owner can be covered on that card — that contradicts family-cover rows on the detail page; treat as Documented-gap conflict and prefer the detail-page family boards when answering premium questions.

Claims FAQ: death certificate; ID of deceased; ID of executor; Master of the High Court letter; insurance document copy; claim form at Post Office. Payout into an account (not cash); open SmartCard if beneficiary has no account. Existing cover opened before age 70 continues after 70.

### Postal Orders and Money Orders (Documented-gap)

Published: a postal order is a promissory note used for sending money through the mail; a money order is purchased for a specific sum and used for payments (including to people without bank accounts). Sandbox banking pack does not seed postal-order ledgers.

### Credit / PostFin (Documented-gap)

PostFin lending appears in corporate navigation and research landscape. Buffr Sandbox **explicitly does not seed** personal/home/vehicle loans or credit cards for `NAMPOST`.

## Published investment interest rates (annual)

### SAVE-AS-YOU-EARN (SAYE)
- Interest rate of 2.75% p.a. tax-free on daily balance.
- Plus a bonus on the total interest earned, depending on the contract period, only paid once when the contract has matured.
- Minimum amount is N$50.00 and recurring monthly payments equal to the initial amount deposit.

| Contract Period | Bonus Percentage |
|---|---|
| 2 Years | 75 % |
| 3 Years | 85 % |
| 4 Years | 100 % |
| 5 Years | 120 % |

### Flexi SAVE-AS-YOU-EARN
- Minimum amount is N$100.00 and additional deposits of N$50.00 and more can be made.
- 1 Year interest: 2.75% p.a. tax free.

Interest calculation: Capital x Term in days divided by 365 x interest rate = Interest.

Example: When investing N$70,500 on a Fixed Term Deposit for 3 Months: N$70,500 x 90 / 365 x 4.40% = N$764.88 interest for the term (about N$254.96 per month).

### Call and notice deposits (published bands)

| Product | N$0 - 99,999 | N$100,000 - 499,999 |
|---|---|---|
| Call Account | 1.53% | 1.57% |
| 32 days Notice deposit | 2.70% | 2.98% |
| 60 days Notice deposit | 3.00% | 3.38% |

Call and notice deposits and My Choice: minimum N$500.00; additional deposits of N$100.00 and more.

### Fixed Term Deposit (FTD) — monthly vs maturity payout

| FTD (Months) | N$0-99,999 Monthly | N$0-99,999 Maturity | N$100,000-499,999 Monthly | N$100,000-499,999 Maturity |
|---|---|---|---|---|
| 3 | 4.00% | 4.01% | 4.15% | 4.16% |
| 4 | 4.53% | 4.56% | 4.60% | 4.63% |
| 5 | 4.60% | 4.64% | 4.68% | 4.73% |
| 6 | 4.87% | 4.92% | 4.95% | 5.00% |
| 7 | 5.12% | 5.19% | 5.17% | 5.24% |
| 8 | 5.15% | 5.23% | 5.20% | 5.28% |
| 9 | 5.17% | 5.26% | 5.25% | 5.34% |
| 10 | 5.20% | 5.30% | 5.27% | 5.38% |
| 11 | 5.22% | 5.34% | 5.30% | 5.42% |
| 12 | 5.50% | 5.64% | 5.58% | 5.72% |
| 18 | 5.65% | 5.88% | 5.73% | 5.97% |
| 24 | 5.80% | 6.13% | 5.88% | 6.22% |
| 36 | 5.98% | 6.53% | 6.05% | 6.62% |

Fixed Term Deposit: minimum N$500.00; additional deposits of N$500.00 or more allowed. For amounts N$500,000 and above, contact NamPost Savings Bank for quoted rates.


## Fee authority (cross-cutting remount)

The same Financial Services Fees 2025/26 table is authoritative for Products, Operations (Customer Billing), and Channels. Key cross-cuts:

| Theme | Selected fees |
|---|---|
| Debit orders | Internal N$13.86; Stop N$13.25; Debit orders N$27.71 |
| SWIFT | Outward/Inward min N$300 max N$760 |
| Confirmations | Business letter N$10.70; Individual N$5.35 |
| Other-bank ATM withdrawal | N$7.20 + N$13.70 per N$500 (max N$35) |
| Other-bank ATM balance enquiry | N$1.60 |
| Wage processing | N$25.52; Pensioners N$17.50 |

## Mail / courier (Documented-gap in banking pack)

Domestic mail, international mail, courier express, fleet, cold chain, PO boxes, and EMS tariffs belong to NamPost Mail & Logistics. In this banking pack they are **Documented-gap** — landscape BA 2 covers the map; do not embed postal tariff matrices here as ASPSP products.

## Example questions

- What is the monthly SmartCard service fee?
- How much is a lost or damaged SmartCard replacement?
- What are Call Account cash deposit fees for the first N$2000?
- What is the NAMPAY / NamPost branch code for EFTs?
- What SmartCard number prefixes do other banks use when paying me?
- What are the Fixed Term Deposit rates for 12 months under N$100,000?
- Is funeral cover seeded in the sandbox?
- Are personal loans available on the NamPost sandbox pack?
- What is the premature investment withdrawal penalty?
- How much is a bank confirmation letter for an individual?

## Open banking surfaces

AIS / PIS / CoF / CoP are Live on shared Buffr Sandbox rails for `NAMPOST`. Product catalogue above is Seeded for the five named products only.

## Worked fee examples (from FS Fees 2025/26 only)

### Example A — Individual cash deposit N$800
Fee rate N$0.80 per N$100 → 8 × N$0.80 = N$6.40.

### Example B — Individual cash deposit N$5,000
Fee rate N$1.58 per N$100 → 50 × N$1.58 = N$79.00 (under max N$3,450).

### Example C — Business cash deposit N$20,000
Fee rate N$2.14 per N$100 → 200 × N$2.14 = N$428.00 (under max N$5,750).

### Example D — Branch cash withdrawal N$1,000
2.45% of N$1,000 = N$24.50, which is above the minimum N$21.36 and below the maximum N$400 → charge N$24.50.

### Example E — Branch cash withdrawal N$50
2.45% of N$50 = N$1.225 → lifts to minimum N$21.36.

### Example F — Call Account first N$2,000 deposit in a month
No Charge per Call Account row. Amounts above N$2,000 in the month attract N$1.78 per N$100 (max N$3,450).

### Example G — Premature investment withdrawal of N$10,000
Penalty 1.15% × N$10,000 = N$115.00.

### Example H — Other-bank ATM withdrawal N$1,000
Base N$7.20 plus N$13.70 per N$500. Two N$500 units → N$7.20 + N$27.40 = N$34.60, capped at maximum N$35 → N$34.60.

## Product comparison (published vs seeded)

| Need | Published NamPost option | Sandbox seed row |
|---|---|---|
| Everyday spend / receive salary | SmartCard Savings | SmartCard Savings |
| Instant access savings | Call Account | Call Account |
| Notice savings | 32-day / 60-day notice | Use Call/SmartSaver facts; notice not separate seed |
| Lock funds for months | Fixed Term Deposit | Fixed Deposit |
| Tax-free contractual save | SAYE / Flexi SAYE | Not seeded — answer from rates table |
| Grant payout account | Social Cash Grant programme | Social Grant Disbursement Account (thin) |
| Funeral cover | N$5,000 bands with monthly premiums | Documented-gap product |
| Borrow | PostFin | Not seeded |

## SmartCard receive instructions (self-contained remount)

When another bank customer pays a NamPost SmartCard holder:
1. Select Namibia Post Ltd as recipient bank.
2. Enter SmartCard number starting with 911 or 922.
3. Use branch code 886-000 where the sending bank requires a branch/sort code.
4. Complete the sending bank’s EFT confirmation steps.

NamPost is a NAMPAY participant. Encourage EFT via Online Banking, MyNamPost, or Post Office OTC for faster turnaround.

## Deposits deep-dive (notice + FTD narrative)

**32-day notice:** customer invests indefinitely but must give 32 days’ notice before accessing funds. Additional deposits of N$100+ are allowed during the month. If rates change, the account is adjusted after 32 days per published copy.

**60-day notice:** same indefinite structure with 60 days’ notice. Higher published rates than 32-day in both balance bands.

**Fixed Term Deposit ladder:** shorter tenors (3–6 months) cluster around the low-to-mid 4% to high 4% monthly payout band for balances under N$100,000; longer tenors (12–36 months) climb toward mid 5% to high 5% monthly and higher maturity payout rates. Larger balances (N$100,000–499,999) publish a small premium over the lower band. Amounts from N$500,000 need a desk quote.

**SAYE:** 2.75% tax-free on daily balance plus a maturity bonus of 75%–120% of total interest depending on 2–5 year contracts. Flexi SAYE offers 1-year 2.75% tax-free with N$100 minimum and N$50+ top-ups.

## Cards authorization vs issuance

Buffr Sandbox `/card` can authorize and capture against synthetic SmartCard-linked accounts. Published first-issue is Free; replacement after loss/damage is N$155.00. Do not invent annual card fees beyond the monthly service / Traderoot / Unmigrated SAP lines on the 2025/26 schedule.

## Explicit Documented-gap catalogue (products)

- Credit cards
- Personal loans / PostFin drawdowns
- Home loans / vehicle finance
- Forex accounts
- Postal order / money order ledgers as balance products
- Mail and courier tariff products (priority letter, EMS, overnight courier, cold chain)
- Hybrid mail centre print services
- Philately collectibles

## More example questions

- Calculate the fee for a N$3,000 individual cash deposit.
- What happens if I withdraw a Call Account investment early?
- What is the maturity payout rate for a 24-month FTD under N$100,000?
- Can I open SAYE with N$50 per month?
- What funeral cover premium applies to account holder only at N$5,000 cover?
- Does the sandbox seed PostFin loans?
- What is the max fee on a business cash deposit?
- How much is CashBack at point of sale?

## Fee schedule reprint (Financial Services Fees 2025/26)

| Item | Fee |
|---|---|
| Call Account first N$2,000 cash deposit per month | No charge |
| Call Account cash deposit above N$2,000 | N$1.78/100 max N$3,450 |
| Investment statement other than normal monthly | N$1 per page |
| Premature investment withdrawal penalty | 1.15% on withdrawal amount |
| SWIFT outward / inward | Min N$300 max N$760 each |
| First SmartCard issue | Free |
| Lost/damaged card admin | N$155.00 |
| Close all card accounts | Free |
| Estate account closure | N$140.00 |
| Traderoot monthly | N$26.00 |
| Unmigrated SAP monthly | N$37.45 |
| Service fee monthly | N$3.50 |
| Statement other than normal | N$1 per page |
| Individual cash deposit N$1–N$1,000 | N$0.80/N$100 |
| Individual cash deposit above N$1,000 | N$1.58/N$100 max N$3,450 |
| Business cash deposit | N$2.14/N$100 max N$5,750 |
| Branch cash withdrawal | 2.45% min N$21.36 max N$400 |
| Internal debit order | N$13.86 |
| Stop orders | N$13.25 |
| Debit orders | N$27.71 |
| Internal account payment | N$15.28 |
| 3rd party payments at branches | N$27.70 |
| Transfer savings → transactional | N$4.00 |
| Transfer transactional → savings | No fee |
| POS / swipe sale fee | N$6.15 |
| CashBack | N$6.00 |
| Balance enquiry / mini statement at branches | N$1.61 / N$1.61 |
| Bank confirmation letter business / individual | N$10.70 / N$5.35 |
| Other-bank ATM withdrawal | N$7.20 + N$13.70 per N$500 max N$35 |
| Beneficiary payments digital registration | Free |
| Beneficiary payments monthly fee | Free / N$10.17 |
| Other-bank ATM balance enquiry | N$1.60 |
| Wage processing fee | N$25.52 |
| Pensioners wage fee | N$17.50 |

## Worked deposit examples

| Deposit | Method | Result |
|---|---|---|
| Individual N$800 cash | N$0.80 per N$100 | N$6.40 |
| Individual N$3,000 cash | N$1.58 per N$100 max N$3,450 | N$47.40 |
| Business N$10,000 cash | N$2.14 per N$100 max N$5,750 | N$214.00 |
| Call Account N$1,500 first deposit month | First N$2,000 free | No charge |
| Branch cash withdrawal N$1,000 | 2.45% min N$21.36 max N$400 | N$24.50 |
| Other-bank ATM N$1,000 | N$7.20 + 2×N$13.70 | N$34.60 |
| Premature Call withdrawal N$10,000 | 1.15% | N$115.00 |
| CashBack at POS | Flat | N$6.00 |
| Internal debit order | Flat | N$13.86 |
| Stop order | Flat | N$13.25 |
| Debit order | Flat | N$27.71 |

