---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_bian_ba_finance_and_risk
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Finance And Risk Management
bian_service_domain: Fraud; Compliance; Market Risk light
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from Achiever brochure contact block and 2025 fee penalty lines. Not a CBS.
source_files:
  - source_consumed/pricing/achiever_banking_2025.md
  - source_consumed/pricing/classic_account_2025.md
  - source_consumed/pricing/bank_charges_poster_2025.md
  - source_consumed/channels/paypulse_what_it_can_do.md
last_reviewed: 2026-11-09
embed: false
---

# Finance And Risk Management — Standard Bank Namibia

## Fraud emergency first steps

1. Stop chatting about OTP, PIN, or card numbers. Never share them in this assistant.
2. Call the published lost-card / fraud line: **061 294 2136** (Achiever brochure 24-hour lost or stolen cards; same number listed for suspected fraud).
3. Call centre for general / fraud routing also listed on Achiever brochure as **92860** and toll free **08000 28000**; fraud call-centre short listing **081 9288**.
4. Block or cancel the card in Internet Banking / App if the customer can still log in safely.
5. Watch statements for unauthorised debits. Dispute paths beyond first contact are Documented-gap — offer branch follow-up.
6. PayPulse card-link OTP belongs only inside PayPulse. If a caller asks for PayPulse OTP, treat it as fraud.

Sandbox: no live Standard Bank fraud case management. Fault-injection accounts only.

## Protection checklist (bank-published posture)

- Prefer Internet Banking, App, and Cellphone Banking over branch cash where appropriate (Achiever brochure banking tips).
- Prefer own Standard Bank ATMs to avoid other-bank ATM fees and skimming risk at unfamiliar machines.
- Keep enough cleared funds to avoid unpaid debit-order penalties (1.50% of value, min N$46.00, max N$200.00 on Classic / Achiever tables).
- Unauthorised overdraft fee N$335.00 and referral fee N$325.00 appear on Classic / Achiever tables — these are billing penalties, not proof of fraud.
- Never click links in unexpected SMS or email that ask for banking passwords.
- Secure sites use https with a lock icon — the bank's own fraud page text uses that check; this pack does not embed external URLs.
- Card replacement after loss: N$202.50 (brochure).

## Compliance light

- Buffr Sandbox is a synthetic ASPSP evidence environment under ETA 4 of 2019. It is not a Bank of Namibia licence claim for Standard Bank Namibia.
- Real AML / CFT casework, sanctions screening, and regulatory reporting are Documented-gap.
- Exchange-control application fees on the 2025 poster (for example normal application min N$982.81; urgent N$1,618.00) are quoted only as published price lines — process SLA is Documented-gap.

## Market / credit risk (customer-facing only)

- Overdraft, credit card, and loan facilities are subject to bank credit approval.
- Poster and brochure penalty interest / usury references on credit cards are Documented-gap for exact rate quotes unless the credit-card brochure line is in Products.
- Do not invent credit limits or affordability outcomes.

## Credit card risk and penalty lines (brochure effective 1 February 2025)

| Item | Fee |
|---|---|
| Late payment / over limit | N$210.00 |
| Unpaid item | 1.50% of value, max N$200.00 |
| Card replacement | N$250.00 |
| Card replacement outside Namibia | Min N$500 or courier cost |
| International currency conversion | 2.75% of value |
| Own ATM cash on credit card | 2.6% of value, min N$13.00 |
| Credit protection plan | N$3.00 per N$1,000.00 |

ATM cash on a credit card attracts interest from day one per brochure; purchases may get up to 55 days interest-free if paid in full. Exact interest rate % remains Documented-gap beyond usury framing.

## Business overdraft risk lines

| Item | Fee |
|---|---|
| Unauthorised overdraft | N$335.00 per item |
| Overdraft initiation (Business Current) | 1.65% of value, min N$3,600.00 |
| Dishonour | 1.50% min N$46 max N$200 |
| Referral fee | N$325.00 |

## Enterprise Direct contacts (Business Banking brochure)

| Need | Published |
|---|---|
| Call centre | 92860 / 92510 |
| Toll-free | 08000 28000 |
| Lost cards 24 hours | 061 294 2136 |
| Suspected fraud call centre | 081 9288 |
| Fraud hotline | 061 294 2136 |

## Open gaps

- Full phishing / smishing FAQ page text not folded under source_consumed in this pass — do not invent essay text.
- Card-stop USSD shortcode not confirmed in the 2025 brochure extracts used here.
- Ombudsman / formal complaints ladder beyond call centre: Documented-gap.

### Social engineering patterns to refuse

| Pattern | Response |
|---|---|
| Caller asks for OTP "from the bank" | Hang up; bank already has OTP channel. Call 061 294 2136 back on published number |
| Chat asks for full card number to "verify" | Refuse. Card PAN never in chat |
| Remote-access / install software request | Refuse. Classic tech-support fraud pattern |
| Urgent Blue Voucher send to "safe account" | Refuse. Verify payee independently |
| Fake App Store link in SMS | Do not click. Install PayPulse only from official stores the customer already trusts |

### Billing penalties versus fraud

Unauthorised overdraft N$335.00 and referral fee N$325.00 are published billing penalties on Classic / Achiever tables. They do not by themselves prove criminal fraud. Unpaid debit-order dishonour (1.50% min N$46 max N$200) is also a billing line. Still escalate if the customer reports they did not authorise the underlying transaction.

### Card and channel controls (published posture)

- Update login details only inside Internet Banking / App.
- Link PayPulse cards only inside PayPulse after OTP on that channel.
- Prefer own ATMs; watch for skimming.
- Use MyUpdates / SMS / email alerts where subscribed (MyUpdates N$12.50).
- After travel, review international ATM and POS fees before disputing "unknown" foreign transactions.

### Sandbox fault injection

Buffr may expose accounts with `error_behavior` for testing. Those are synthetic. Do not tell a real customer their live SB account is in fault-injection mode.

## Example questions

- What number do I call for a lost card?
- What should I do if someone asks for my OTP?
- Card replacement fee after fraud?
- Unpaid debit-order penalty?
- Does the sandbox run live fraud cases?
- Is an unauthorised overdraft fee the same as fraud?
- Someone wants remote access to fix my banking — what do I do?


## Fraud contact block (reprint)

| Need | Number |
|---|---|
| Lost or stolen cards (24 hours) | 061 294 2136 |
| Suspected fraud | 061 294 2136 |
| Call centre | 92860 |
| Toll free | 08000 28000 |
| Fraud call-centre short list | 081 9288 |

## Exchange-control fee awareness

Customers asking about BoN / exchange-control applications may be quoted poster minima (normal min N$982.81; urgent N$1,618.00; information-only N$690.68). Process steps and timelines are Documented-gap — FX Banking portal / branch.

## Letter of credit and guarantee highlights (poster)

| Item | Fee |
|---|---|
| LC establishment/advising | 1.00%, min N$543.67 |
| Teletransmission fee | N$160.00 |
| LC extensions / inward TT cells | Quote poster cells N$970.87 / N$67.90 when relevant |
| Guarantees establishment/amendment | 1.00%, min N$900.93 |

These are price lines for awareness, not a promise that sandbox issues LCs.

## Assistant refusal list

- Remote desktop apps
- Gift-card payment for "verification"
- Sharing screen OTP
- Sending Blue Voucher to "bank investigator"
- Installing APK outside official stores


## Penalty versus fraud worksheet

| Event | Likely category | First quote |
|---|---|---|
| Debit order bounced | Billing penalty | Dishonour 1.50% min N$46 max N$200 |
| Overdraft without arrangement | Billing penalty | N$335.00 unauthorised overdraft (Achiever/Digi Youth tables) |
| Card used in another country overnight | Possible fraud | Lost-card line 061 294 2136; review POS international fees |
| OTP requested by phone | Fraud attempt | Refuse; call back on published number |
| PayPulse send to wrong number | Ops / care | Call centre; do not resend |

## Compliance reminders for assistants

- ETA 4 of 2019 grounds electronic communications in Buffr Sandbox.
- Do not claim BoN licensing for the sandbox.
- Do not provide legal advice; fee quotes are published price lines only.

## Credit card interest-free note (brochure)

Up to 55 days interest-free on purchases if the balance is paid in full. ATM cash attracts interest from day one. Exact interest rate % remains Documented-gap beyond usury framing on poster cells.

## Safe-custody poster lines (risk-adjacent)

| Item | Fee |
|---|---|
| Sealed bags / deed boxes | N$750.00 p.a. |
| Access fee | N$95.00 |
| Open custody lodgement | N$450.00 p.a. |

## Example questions (more)

- Credit card late payment fee?
- Business overdraft initiation minimum?
- Exchange-control urgent application fee?
- Lost-card 24-hour number?
- Credit card replacement fee versus debit card replacement?
- Referral fee amount on Achiever tables?
- Unauthorised overdraft fee on Digi Youth?
- Safe-custody annual deed-box fee?
- Credit protection plan rate?

