---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_paypulse_digital
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: PayPulse; USSD; Mobile Wallet
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Documented-gap
source_note: Manual synthesis from PayPulse published guides. Digital analogue of the Bank Windhoek WhatsApp banking file.
source_files:
  - source_consumed/channels/paypulse_what_it_can_do.md
  - source_consumed/channels/paypulse_step_by_step.md
  - source_consumed/pricing/bank_charges_poster_2025.md
last_reviewed: 2026-11-09
embed: false
---

# PayPulse — Standard Bank Namibia

Digital analogue of the Bank Windhoek whatsapp_banking.md. Standard Bank Namibia's primary published wallet is PayPulse, not WhatsApp Banking.

Sandbox fidelity: Documented-gap as a live wallet runtime. Facts below are for customer RAG. Seeded ASPSP payments still use Buffr synthetic rails under institution_code=SB.

## How to start

1. Dial `*140*6626#`, or install PayPulse from the App Store or Google Play.
2. Open PayPulse and choose Register.
3. Enter mobile number, name, surname, and email.
4. Confirm the SMS OTP on PayPulse (never share OTP in this chat).
5. Create the PayPulse account when prompted.

A Standard Bank transactional account is not required to register.

## Who can use it

Anyone who completes PayPulse registration per the published guide. International use and merchant acceptance follow PayPulse terms — quote only what is published; otherwise mark Documented-gap.

## What you can do

| Capability | Published fact |
|---|---|
| Send money | To any mobile in Namibia, even if the recipient has no PayPulse account |
| Link cards | Up to three debit or credit cards from any bank |
| Airtime | MTC and TN Mobile, prepaid or contract |
| Bills | DStv, GOtv, BoxOffice, invoices, rates and taxes, and more |
| Parking | Scan parking ticket and pay |
| Electricity | Top up with meter number |
| Merchant pay | Pay for goods and services |
| Deposit / withdraw | Standard Bank branches or selected merchants (for example Pick n Pay, Woermann Brock) |
| Blue Voucher | Send a voucher redeemable at Standard Bank ATMs |

### Blue Voucher fee bands (2025 poster / brochures)

| Amount band | Fee |
|---|---|
| N$0 – N$500 | N$12.50 |
| N$501 – N$2,000 | N$18.00 |
| N$2,001 – N$4,000 | N$34.50 |
| N$4,001 – N$5,000 | N$42.00 |

### Send money (beat-by-beat)

1. Select Send Money.
2. Enter amount.
3. Enter mobile number or pick a contact.
4. Choose PayPulse account or linked card.
5. Confirm details and send.

### Link a card (beat-by-beat)

1. Open Profile.
2. Add Card.
3. Enter name, card number, expiry, CVV on PayPulse.
4. Confirm OTP on PayPulse.
5. Card is linked.

## Security

- Never share PIN, OTP, CVV, or full card number in chat or with callers who claim to be the bank.
- Card linking and payment confirmation happen only inside PayPulse or the bank's channels.
- If fraud is suspected, use the published fraud line 061 294 2136 and the Finance And Risk pack.
- Temporary or one-time codes from SMS are for the bank's app only.

## Timing

USSD and app availability follow published bank uptime. Instant wallet sends are subject to PayPulse limits in the published guide. Sandbox does not execute live PayPulse clearing.

## Example questions

- How do I open PayPulse?
- Do I need a Standard Bank account?
- What can PayPulse pay?
- What are Blue Voucher fees?
- Is OTP safe to share in this chat?
