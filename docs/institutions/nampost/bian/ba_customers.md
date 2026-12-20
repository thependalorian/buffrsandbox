---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: nampost_bian_ba_customers
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Customers
bian_service_domain: Sales; Relationship Management; Customer Care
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


# Customers — NamPost

## Sales / product selection

Guide customers to the seeded catalogue first:

1. **SmartCard Savings** — transactional SmartCard (documents listed in Products)
2. **Call Account** — accessible savings, min N$500
3. **SmartSaver** — seeded savings pocket analogue
4. **Fixed Deposit** — term deposit, min N$500
5. **Social Grant Disbursement Account** — thin G2P account category

Published but not seeded: funeral cover (SmartCard holders under 70), SAYE / Flexi SAYE, 32/60-day notice accounts, postal/money orders, PostFin credit.

### Opening a SmartCard (sales script facts)

Individuals need ID / licence+birth certificate / passport. Minors need birth certificate plus parent or court-appointed guardian ID. Businesses need IDs of members/directors/signatories plus registration documents or Ministry receipt, and resolutions where required.

First card issue is Free per FS Fees 2025/26. Monthly service fee N$3.50.

## Relationship Management / eligibility / consent

- Research framing: ~1.8M customers; deposits under BoN supervision.
- Sandbox uses synthetic customers only — no live KYC store.
- Funeral cover requires ongoing SmartCard use at least once a month (published).
- Consent for open banking is Buffr Sandbox consent-service behaviour, not NamPost EXCO policy text.

### Published banking details for certain payments

When paying NamPost Savings Bank via the published collection account:
- Standard Bank Main Branch Windhoek, account 241733979, branch 082372
- Reference: investment / SmartCard account number
- SWIFT SBNMNANX

## Customer Care

### Contact and complaints

Published Interaction Portal for complaints or simple enquiries to the relevant department or branch. Tip-off hotline appears in site navigation. Sandbox does not operate these channels.

### Lost / damaged SmartCard

Lost/Damaged Card Admin Fee: **N$155.00**. Closing card accounts: Free. Estate closures: N$140.00.

### Fraud handoff

If a customer reports suspected fraud (for example pensioner fraud news framing Jul 2025), direct them to official NamPost investigation / tip-off channels. Sandbox cannot reverse live NamPost ledger entries — only synthetic demo accounts.

### Funeral claim FAQ (published)

Requirements to open cover: SmartCard holder; below age 70.
Claim: visit Post Office with death certificate, ID of deceased, ID of executor/beneficiary; payout into an account (advise opening SmartCard if no account) — not cash.

### Fee answers customers ask most

| Question | Answer (FS Fees 2025/26) |
|---|---|
| Monthly service fee | N$3.50 |
| Mini statement in branch | N$1.61 |
| Individual confirmation letter | N$5.35 |
| Business confirmation letter | N$10.70 |
| Internal debit order | N$13.86 |
| Debit order | N$27.71 |

## Example questions

- What documents do I need to open a SmartCard for my child?
- What is the lost SmartCard fee?
- Can I get funeral cover without a SmartCard?
- How are funeral claims paid?
- What seeded products exist for NamPost in the sandbox?
- How do I complain to NamPost?

## Customer journeys

### Journey — New individual SmartCard
1. Bring Namibian ID (or licence + birth certificate, or passport if foreigner).
2. Open SmartCard at Post Office; first card Free.
3. Note account number (911/922) and branch code 886-000 for employers/payers.
4. Optionally enrol MyNamPost.
5. Understand monthly service fee N$3.50 and cash deposit tiers.

### Journey — Parent opening for a minor
Bring minor’s full birth certificate and parent ID, or guardian ID plus Magistrate’s court appointment letter.

### Journey — Small business SmartCard
Bring IDs of members/directors and authorised signatories, registration documents with Ministry stamp or receipt, and resolutions for other entities.

### Journey — Start Call Account
Minimum N$500; can add N$100+; access anytime; watch first N$2,000/month free cash deposit rule and 1.15% premature penalty if products with penalties apply.

### Journey — Place a Fixed Deposit
Minimum N$500; choose tenor 3–36 months; compare monthly vs maturity payout rates; ask desk for N$500,000+.

### Journey — Add funeral cover
Must be SmartCard holder under 70; apply at Post Office; keep card active monthly; know claim document list.

### Journey — Lost card
Report promptly; expect N$155.00 admin fee; closure of accounts is Free if closing rather than replacing.

## Complaints and care ladder (published light)

1. Start at the Post Office where the issue occurred.
2. Use Interaction Portal for department/branch routing.
3. Tip-off hotline for integrity concerns.
4. For sandbox-only issues, use Buffr Sandbox support — not NamPost EXCO.

## Eligibility quick matrix

| Product / service | Key eligibility (published) |
|---|---|
| SmartCard individual | Namibian ID / accepted alternate ID docs |
| SmartCard minor | Birth cert + parent/guardian docs |
| SmartCard business | IDs + registration + resolutions |
| Funeral cover | SmartCard holder, under 70 |
| Call / notice / FTD | Minima N$500 (SAYE N$50 / Flexi N$100) |
| Social Cash Grant | MoF beneficiary rules (ops Documented-gap) |
| PostFin loan | Documented-gap — not sold via sandbox seed |

## Consent and privacy (light)

Sandbox OB consent is mediated by Buffr consent-service. Do not invent NamPost privacy-policy clauses beyond: customers should read live NamPost privacy/terms on the official site; BA bodies stay text-only without links.

## Care FAQ bank

- **Q:** Can funeral claims be paid in cash? **A:** Published FAQ directs payout into an account; advise opening SmartCard if needed.
- **Q:** What documents for a claim? **A:** Death certificate, deceased ID, executor/beneficiary ID.
- **Q:** How much is a mini statement? **A:** N$1.61 at NamPost branches.
- **Q:** How do I give my employer bank details? **A:** Namibia Post Ltd, SmartCard 911/922, branch 886-000.
- **Q:** Are loans available here? **A:** Not in the Buffr Sandbox NamPost seed pack.

## Relationship notes for supervisors

Synthetic customers demonstrate AIS balances and PIS payments. They are not the 1.8M live base. KYC depth, CDD refresh cycles, and credit bureau pulls are Documented-gap.

## More example questions

- What does a guardian need to open a minor SmartCard?
- What is the monthly funeral premium for account holder only at N$5,000 cover?
- How do I reference a payment into the NamPost Savings Bank collection account at Standard Bank?
- What is the estate account closure fee?
- Can the sandbox erase my live NamPost data?

## Sales cue card

| Need | Product cue |
|---|---|
| Everyday transactional | SmartCard (911/922) |
| Save with notice | Call / Notice / FTD / SAYE (minima N$500 / SAYE N$50 / Flexi N$100) |
| Funeral | Account holder under 70; premiums from product pages |
| Employer deposit details | Namibia Post Ltd; 911/922; branch 886-000 |
| Digital banking | MyNamPost / Internet Banking — Documented-gap runtime |
| Loans | PostFin Documented-gap — not seeded |

## Care fee cues

| Ask | Fee |
|---|---|
| Lost SmartCard | N$155.00 |
| Estate closure | N$140.00 |
| Confirmation letter individual / business | N$5.35 / N$10.70 |
| Mini statement at branch | N$1.61 |
| Close card account | Free |

## Objection handling

| Objection | Response |
|---|---|
| Open loan here | Not in sandbox seed; Documented-gap |
| Waive deposit fee | Cannot waive; quote 2025/26 schedule |
| Track my parcel in banking chat | Mail/courier Documented-gap in banking pack |
| Delete live NamPost data via sandbox | Refuse — synthetic only |

## Sales fee honesty

Quote Financial Services Fees 2025/26. Do not invent income bands for SmartCard. Funeral cover requires SmartCard holder under 70 per published FAQ framing. Investment minima: Call/Notice/FTD N$500; SAYE N$50; Flexi SAYE N$100.

## Care scripts

| Customer says | Assistant does |
|---|---|
| Lost card | N$155.00 admin; Post Office — sandbox cannot replace |
| Need bank letter | Individual N$5.35 / business N$10.70 |
| Employer needs bank details | Namibia Post Ltd; 911/922; 886-000 |
| Wrong EFT into SmartCard | Capture details; Post Office / call path — SLA Documented-gap |
| Funeral claim docs | Death certificate; deceased ID; executor/beneficiary ID |
| Open account in chat | Refuse; Post Office onboarding |

## Relationship Management

| Segment | Desk |
|---|---|
| Retail SmartCard | Post Office network |
| Digital | MyNamPost Documented-gap runtime |
| Grants | Social Cash Grant — MoF rules; ops logistics Documented-gap |
| Business SmartCard | Registration + resolutions docs |
| Sandbox OB | Buffr consent + NAMPOST rails |

## Example questions (more)

- Branch code for employer deposits?
- Mini statement fee at branch?
- Estate closure fee?
- Can sandbox open a live SmartCard?

## Eligibility board

| Product | Cue |
|---|---|
| SmartCard individual | Namibian ID / accepted alternate ID |
| SmartCard minor | Birth cert + guardian docs |
| SmartCard business | IDs + registration + resolutions |
| Funeral cover | SmartCard holder under 70 |
| Call / notice / FTD | Min N$500 |
| SAYE / Flexi SAYE | Min N$50 / N$100 |
| Social Cash Grant | MoF beneficiary rules — ops Documented-gap |
| PostFin | Documented-gap — not seeded |

## FAQ bank (expanded)

- **Q:** Branch code? **A:** 886-000.
- **Q:** SmartCard number format? **A:** Starts with 911 or 922.
- **Q:** Lost card fee? **A:** N$155.00.
- **Q:** Close ordinary card account? **A:** Free.
- **Q:** Estate closure? **A:** N$140.00.
- **Q:** Individual confirmation letter? **A:** N$5.35.
- **Q:** Business confirmation letter? **A:** N$10.70.
- **Q:** Mini statement? **A:** N$1.61 at NamPost branches.
- **Q:** Loans in sandbox? **A:** Not seeded.
- **Q:** Track parcel here? **A:** Mail Documented-gap in banking pack.

## Sales comparison cues

| Need | Prefer |
|---|---|
| Lowest card issue cost | First SmartCard Free |
| Everyday POS | SmartCard; POS fee N$6.15 |
| Save short-term | Call Account; first N$2,000 deposit/month free |
| Fixed term | FTD — rates in Products interest section |
| Tax-free save habit | SAYE / Flexi SAYE |
| Funeral | Published cover tables — under 70 |
| Employer salary deposit | 886-000 + 911/922 |

## Care worked examples

| Ask | Answer |
|---|---|
| Deposit N$800 as individual | N$0.80×8 = N$6.40 |
| Lost card tonight | Post Office; N$155.00 admin |
| Need letter for landlord | Individual confirmation N$5.35 |
| Close deceased account | Estate closure N$140.00 |
| Open loan in chat | Refuse — PostFin Documented-gap |

## Relationship honesty

Synthetic customers demonstrate AIS balances and PIS payments. They are not the live NamPost base. KYC depth, CDD refresh, and credit bureau pulls are Documented-gap. Sandbox cannot erase live NamPost data.

## Example questions (still more)

- SAYE minimum?
- Flexi SAYE minimum?
- Funeral age limit?
- Business SmartCard docs?
- Social grant ops in sandbox?

## Funeral premium board (prefer product detail page)

| Cover | Premium |
|---|---|
| Account Holder N$5,000 | N$10.99 |
| Family Cover N$5,000 (Account Holder + Spouse/Partner) | N$20.88 |
| Family Cover N$5,000 (Account Holder + Spouse/Partner + up to 5 children) | N$26.37 |
| Family Cover N$5,000 (Account Holder + up to 5 children) | N$16.48 |
| Account Holder N$10,000 | N$21.98 |
| Family Cover N$10,000 (Account Holder + Spouse/Partner) | N$41.76 |
| Family Cover N$10,000 (Account Holder + Spouse/Partner + up to 5 children) | N$52.73 |
| Family Cover N$10,000 (Account Holder + up to 5 children) | N$32.96 |

Who can apply: any SmartCard account holder under age 70. SmartCard must be used at least once a month once cover is taken. Claims paid within 48 working hours after valid certified docs at any branch. Policy must exist 6 months since inception; accidental death covered after first premium. Benefits claimed within 52 weeks of member death. Funeral is published bancassurance — Documented-gap as a seeded product.

Care honesty on conflicts: do not quote FAQ N$4,000 / N$9.99 or hub N$9.99 as current without also stating the detail-page boards. The published FAQ (26 entries) is secondary to current product pages. FAQ says only the owner can be covered on the SmartCard — conflicts with family-cover premiums; prefer detail page for family premiums.

## Opening docs reprint

Individual SmartCard: Namibian Identity Document; or drivers licence together with Namibian Birth Certificate; or Passport (foreigner).

Minor SmartCard: full birth certificate of minor; parent Namibian ID; or legal guardian Namibian ID plus Magistrate letter appointing guardian.

Business SmartCard: Namibian IDs of all members/directors; IDs of authorised signatories if not members/directors; registration documents with Ministry of Industrialization, Trade and SME Development stamp or Ministry receipt; other entities need a resolution letter.

## Care HQ contact

Namibia Post Limited, 175 Independence Avenue, Windhoek. Tel (+264) 61 201 9311. Prefer Post Office / Interaction Portal for live care — sandbox cannot open live SmartCards or process live funeral claims.

## SmartCard FAQ (published page 1)

- Third-party payments on SmartCard: active on POS at NamPost and retail merchants when the client has the third party's account number and banking details (examples named: Telecom, City of Windhoek, Edgars).
- Merchant acceptance: published FAQ states 151 registered merchants throughout Namibia.
- Published FAQ on SmartCard: internet banking is not available on the SmartCard account; a debit order from a SmartCard to an investment is not possible and a manual transfer is the route; salary payment needs a SmartCard opened with a minimum deposit of N$50.00 and the Unique SmartCard Number given to the employer; funds sent from overseas go through the savings bank's correspondent account with the SmartCard or investment number as reference and credit in about 5 working days. The FAQ conflicts with the internet banking and mobile app page on internet banking, so quote the product page for channels and the FAQ only as a dated customer answer.
- All 26 FAQ entries are ingested (Funeral Cover 8, SmartCard 10, Social Cash Grant 8).

## Care fee dispute board

| Dispute | Quote |
|---|---|
| Lost/damaged card | N$155.00 |
| Estate closure | N$140.00 |
| Confirmation letter individual | N$5.35 |
| Confirmation letter business | N$10.70 |
| Branch balance / mini statement | N$1.61 |
| POS swipe | N$6.15 |
| CashBack | N$6.00 |
| Debit order | N$27.71 |
| Stop order | N$13.25 |
| Wage processing | N$25.52 (pensioners N$17.50) |

