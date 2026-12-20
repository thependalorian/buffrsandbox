---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_bian_ba_customers
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Customers
bian_service_domain: Sales; Relationship Management; Customer Care
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from 2025 brochures and published contact facts. Not a CBS.
source_files:
  - source_consumed/pricing/basic_blue_account_2025.md
  - source_consumed/pricing/classic_account_2025.md
  - source_consumed/pricing/achiever_banking_2025.md
  - source_consumed/pricing/digi_youth_2025.md
  - source_consumed/pricing/pioneer_account_2025.md
  - source_consumed/pricing/senior_transact_2025.md
  - source_consumed/channels/paypulse_what_it_can_do.md
  - source_consumed/channels/branches_and_service_centres_2024.md
last_reviewed: 2026-11-09
embed: false
---

# Customers — Standard Bank Namibia

BIAN Business Area: Customers. Sales selection, eligibility and care — not ledger internals.

## Sales / product selection

Help the customer choose a published 2025 product, then hand off to Products for fee tables and to Channels for how to bank.

| Customer need | Typical product | Why |
|---|---|---|
| Lowest monthly fee / basic transactional | Basic Blue | Monthly management Free; three free own-ATM withdrawals per month |
| Everyday PAYT current account | Classic | Monthly management N$65.50; PAYT on most lines |
| Bundled electronic banking | Achiever | Bundled monthly N$169.00 or PAYT N$76.50; local debit swipes Free on bundled |
| Youth digital | Digi Youth | Monthly Free; min balance N$20.00; own ATM N$8.20 flat; local swipe Free |
| Student | Pioneer | Monthly N$10.50; own ATM N$8.20 flat; local and international swipe Free |
| Senior | Senior Transact | Monthly Free; 2 free own-ATM and 2 free branch cash per month |
| Savings | PlusPlan / Pure Save | Monthly N$53.25 / N$25.00; min balance N$50.00 |
| Premium relationship | Prestige | Bundled N$246.00 or PAYT N$93.00; sandbox runtime Documented-gap |
| Private | Private Banking brochure | Exists under source_consumed; sandbox runtime Documented-gap |
| Wallet without bank account | PayPulse | Register without SB account; Channels / PayPulse file |
| Business | Business Current | Minimum monthly N$210.00; cash deposit N$14.00 + 3.84% |

Do not recommend SA-only product names. Do not invent income bands that are not on the brochure in front of you — if eligibility text is missing, say Documented-gap and offer branch handoff.

### Youth / student / senior selection (published fee cues)

| Ask | Digi Youth | Pioneer | Senior Transact |
|---|---|---|---|
| Monthly management | Free | N$10.50 | Free |
| Own ATM | N$8.20 flat | N$8.20 flat | 2 free then N$2.70/N$100 min N$13.50 |
| Local debit swipe | Free | Free | Free |
| International debit swipe | N$5.00 + 3% | Free | N$5.00 + 3% |
| Internal / external debit order | N$12 / N$32 | N$12 / N$32 | N$10 / N$10 |
| MyUpdates | Free | Free | Free |

Guardian / enrolment / age proof processes beyond brochure titles: Documented-gap — branch.

### Account opening and closure (published fee lines)

| Item | Basic Blue | Classic | Achiever |
|---|---|---|---|
| Account opening | Free | Free | Free |
| Account closure | Free | Free | Free |
| First ATM card issue | Free | Free | Free |
| Card replacement | N$202.50 | N$202.50 | N$202.50 |

### Standing orders and debit orders (care context)

| Item | Basic Blue | Classic | Achiever |
|---|---|---|---|
| Standing order establishment | Free | N$32.00 | N$32.00 |
| Standing order basic charge | Free | N$16.50 | N$16.50 |
| Internal debit order | Free | N$12.00 | N$12.00 |
| External debit order | Free | N$32.00 | N$32.00 |
| Dishonour fee | 1.50% min N$46 max N$200 | Same | Same |

## Relationship Management / eligibility / consent

- KYC and onboarding documents: follow bank branch process. Sandbox AIS accounts are synthetic — not live KYC.
- Consent for open banking is Buffr Sandbox consent, separate from the bank's retail marketing consent.
- Credit, overdraft and loan offers are subject to bank approval; quote only published brochure lines (unauthorised overdraft N$335.00; referral fee N$325.00 on Classic / Achiever).
- Alerts: email Free; SMS Free on Classic/Basic Blue tables; MyUpdates N$12.50 monthly where listed.
- Achiever bundled option includes bancassurance-style embedded benefits on the brochure (death / physical impairment cover capped examples; funeral lump sum N$10,000). Treat as published marketing benefits — underwriting detail Documented-gap.
- Prestige and Private relationship desks are Documented-gap for sandbox runtime; still name them when the customer asks what premium products exist.

## Customer Care

### Contact and branch

| Need | Published path |
|---|---|
| General enquiries | Branch / service centre or brochure call centre 92860 |
| Toll free (Achiever brochure) | 08000 28000 |
| Lost or stolen cards (24 hours) | 061 294 2136 |
| Suspected fraud | 061 294 2136; Achiever also lists 081 9288 |
| Bank confirmation letter | N$25.00 on Classic / Achiever information tables |

Never collect passwords, PIN, OTP, or full card numbers in chat. For PayPulse registration OTP, send the customer back to PayPulse.

Illustrative Windhoek points of representation for care routing: Ausspannplatz branch 82672 (061 294 9500); Maerua Mall 86872 (061 417 900); Grove Mall service centre 87472 (061 294 4712); Katutura 82972 (061 294 9200).

### Complaints and disputes

Published complaints ladder beyond call-centre first contact is Documented-gap in this pack — do not invent Ombudsman steps. Fee disputes: restate the 2025 poster or brochure line and offer branch follow-up.

### Lost card and fraud handoff

1. Tell the customer to call 061 294 2136.
2. Advise blocking the card in the bank's app if available.
3. Do not ask for card PAN or OTP to verify.
4. Card replacement fee N$202.50 once a new card is issued.

### Close account

Account closure is Free on Basic Blue and Classic tables. Estate closures and special cases: Documented-gap — branch.

### Vulnerable / youth / senior care notes

- Digi Youth and Pioneer: use youth brochure eligibility; do not invent age cut-offs if the extract is unclear.
- Senior Transact: senior brochure; hand off for proof-of-age requirements if unpublished here.
- Basic Blue is the low-cost transactional entry for customers who need free monthly management.

### Sales conversation patterns

| Customer says | Agent does |
|---|---|
| "Cheapest account" | Point to Basic Blue free monthly management; confirm ATM free-withdrawal count |
| "I swipe a lot" | Compare Achiever bundled N$169.00 (local swipes Free) vs Classic PAYT N$5.00 per swipe |
| "I am a student / youth" | Digi Youth or Pioneer brochure; do not invent age cut-offs |
| "I am a pensioner" | Senior Transact brochure |
| "I only need a wallet" | PayPulse — no SB account required |
| "Business account" | Business Banking brochure / Business Online |
| "Private banking" | Prestige / Private — Documented-gap runtime; still name products |

### Relationship follow-ups

- After product selection, offer Channels how-to (IB / App / PayPulse) and Operations fee quote for the first cash or transfer the customer cares about.
- If the customer is angry about a fee, restate the brochure line and offer 92860 / branch — do not waive fees in chat.
- If the customer reports fraud mid-sales, switch to Finance And Risk first steps immediately.

### Care scripts (short)

**Lost card:** Call 061 294 2136 now. I will not take your card number. Replacement is N$202.50 once reissued.

**OTP request:** I will never ask for OTP. Hang up on anyone who does. Continue only inside the bank's app or PayPulse.

**Fee dispute:** Classic monthly management is N$65.50 on the 2025 brochure. If your statement differs, take the statement to branch with that brochure line.

## Example questions

- Which account has free monthly management?
- What is Classic monthly management in 2025?
- How do I report a lost card?
- Can you take my OTP to finish PayPulse signup?
- What does a bank confirmation letter cost?
- What is the Achiever bundled monthly fee?
- I swipe often — Classic or Achiever?
- Where do I bank in Ondangwa?


## Eligibility honesty rules

1. If the brochure states an income band, quote it. If it does not, say Documented-gap.
2. Digi Youth minimum balance N$20.00 is published — enforce that fact in sales talk.
3. Basic Blue has N$0.00 minimum balance on brochure.
4. Never promise overdraft approval.
5. Never promise PayPulse merchant acceptance outside Namibia without a published line.

## Care metrics the assistant may state

| Fact | Source |
|---|---|
| Lost card line | 061 294 2136 |
| Call centre | 92860 |
| Toll free | 08000 28000 |
| Card replacement | N$202.50 |
| Bank confirmation letter | N$25.00 |
| Classic monthly | N$65.50 |
| Achiever bundled monthly | N$169.00 |
| Basic Blue monthly | Free |

## Branch care examples

| Town | Example POR | Phone |
|---|---|---|
| Windhoek CBD | Windhoek branch 82372 | 061 294 4203 |
| Windhoek mall | Maerua Mall 86872 | 061 417 900 |
| Northern | Ondangwa 85972 | 065 240 336/7/8 |
| Coastal | Walvis Bay 2272 | 064 201 1111 |
| North-east | Rundu 85173 | 066 265 900 |
| South | Keetmanshoop | 063 223 274/5 |

## Complaint intake (sandbox)

Sandbox does not file live complaints. Capture the issue summary, quote the fee line, and direct the customer to 92860 or branch. Do not invent ticket numbers.


## Sales objection handling

| Objection | Response |
|---|---|
| "Fees too high on Classic" | Compare Basic Blue free monthly or Achiever bundled if heavy electronic use |
| "I only use cash" | Explain own-ATM vs other-bank ATM and branch min fees; still offer Basic Blue |
| "I need WhatsApp banking" | SB publishes PayPulse, not WhatsApp Banking |
| "Can you open it here?" | Sandbox cannot open live SB accounts; direct to branch / digital apply |
| "Waive my fee" | Assistant cannot waive; quote brochure and offer 92860 |

## Consent and privacy (light)

Open-banking consent is Buffr Sandbox consent. Bank marketing consent and credit-bureau consent are bank processes — Documented-gap for exact form wording. Never ask for ID document images in chat.

## Care scripts (fee disputes)

| Customer says | Assistant does |
|---|---|
| "Why was I charged N$13 for a payment?" | Ask product name; quote electronic account payment line for that brochure |
| "My ATM fee looks wrong" | Ask own vs other-bank ATM and product; Digi Youth/Pioneer are flat N$8.20 own-ATM |
| "Senior should be free ATM" | Confirm Senior Transact; 2 free own-ATM then band; other-bank ATM still charged |
| "Waive the fee" | Cannot waive; offer 92860 / branch with brochure quote |
| "Open Prestige here" | Sandbox cannot open live SB accounts; quote Prestige monthly N$246 bundled / N$93 PAYT and send to branch |

## Eligibility honesty rules

- Basic Blue / Classic / Achiever: do not invent income bands not printed on the brochure in hand.
- Digi Youth / Pioneer / Senior: name the product from the brochure title; age/student proof process Documented-gap beyond title.
- Business Current N$210.00 monthly is not a personal Classic substitute.
- PayPulse is not an ASPSP seeded ledger product.

## Monthly fee cue card

| Product | Monthly management |
|---|---|
| Basic Blue | Free |
| Digi Youth | Free |
| Senior Transact | Free |
| Pioneer | N$10.50 |
| Classic | N$65.50 |
| Achiever PAYT / Bundled | N$76.50 / N$169.00 |
| Prestige PAYT / Bundled | N$93.00 / N$246.00 |
| Savings Pure Save / PlusPlan | N$25.00 / N$53.25 |
| Business Current | N$210.00 minimum |

## Example questions (more)

- Pioneer versus Digi Youth own-ATM fee?
- Senior free ATM count?
- Prestige bundled monthly fee?
- Business Current monthly minimum?
- Can sandbox open a live Classic account?

