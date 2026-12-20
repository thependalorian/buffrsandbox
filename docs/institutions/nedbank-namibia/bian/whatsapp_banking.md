---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: ned_mobimoney_digital
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: MobiMoney; Mobile Banking; CashOut
institution: Nedbank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Documented-gap
source_note: Manual synthesis from MobiMoney client guide and Banking Fees Send Money bands. Digital analogue of the Bank Windhoek WhatsApp banking file. Nedbank Namibia primary published wallet is MobiMoney, not WhatsApp Banking.
source_files:
  - source_consumed/channels/mobimoney_client_guide.md
  - source_consumed/channels/mobimoney_page.md
  - source_consumed/pricing/banking_fees_2025.md
last_reviewed: 2026-11-09
embed: false
---

# MobiMoney — Nedbank Namibia

Digital analogue of the Bank Windhoek whatsapp_banking.md. Nedbank Namibia’s primary published wallet is MobiMoney, not WhatsApp Banking.

Sandbox fidelity: Documented-gap as a live wallet runtime. Facts below are for customer RAG. Seeded ASPSP payments still use Buffr synthetic rails under institution_code=NED.

## How to start

1. Dial `*140*002#` on a cellphone.
2. Enter name, surname, and ID/passport number.
3. Create a 5-digit PIN.
4. Receive confirmation SMS.

Cellphone number is the MobiMoney number. A Nedbank bank account is not required. No registration fee. No monthly management fee. No minimum balance.

## Who can use it

Anyone with an identity number/passport number within Namibia and a cellphone, per the client guide. Non-Nedbank clients can register. Devices: any phone that can dial the USSD string (smartphones and feature phones).

## What you can do

| Capability | Published fact |
|---|---|
| Receive money | Into MobiMoney wallet |
| Withdraw cash | Nedbank ATM cardless (OTP flow) |
| Top up / transfer | Existing Nedbank account holders: inter-account transfers to/from wallet Free |
| Buy prepaid | Airtime or electricity |
| Pay bills | e.g. DStv |
| View statement | USSD Statement option |
| Send Money bands | Same NAD bands as Banking Fees Send Money |

### Send Money bands (Banking Fees 2025 / guide)

| Amount | Fee |
|---|---|
| N$0 – N$500 | N$12.50 |
| N$501 – N$1,000 | N$24 |
| N$1,001 – N$1,500 | N$32 |
| N$1,501 – N$4,000 | N$37.50 |
| N$4,001 – N$5,000 | N$38.50 |

### Other wallet fees from client guide

| Item | Fee |
|---|---|
| Transfer Nedbank account ↔ wallet | Free |
| Buy electricity | Free |
| Buy water | N$2.30 |
| Buy airtime and data | N$13.00 |
| Bill payments | Free |
| Receive deposit into wallet | N$0.00 |

ATM cash fee: guide prints “First monthly withdrawal free thereafter N$11.99” under Send Money to ATM / Wallet, and also “ATM withdrawal from Wallet — Free”. Quote both printed lines; do not choose one by assumption. Hand to +264 81 959 2222 when the customer needs a single authoritative cell.

### Daily limits

| Limit | Amount |
|---|---|
| Maximum daily deposit | N$5,000 |
| Maximum daily balance | N$5,000 |
| Daily cash withdrawal | N$5,000 |

### Cardless ATM withdrawal (beat-by-beat)

On phone:

1. Dial `*140*002#`.
2. Log in with PIN.
3. Select Withdraw at Nedbank ATM.
4. Receive OTP.

At Nedbank ATM:

1. Select Cardless transactions.
2. Select MobiMoney Withdrawal.
3. Enter cellphone number.
4. Enter OTP.
5. Enter amount and confirm twice.
6. Take cash.

### Buy airtime or electricity (beat-by-beat)

1. Dial `*140*002#` and log in with PIN.
2. Select Buy.
3. Enter amount and cellphone or meter number.
4. Confirm.

### Pay bills (beat-by-beat)

1. Dial `*140*002#` and log in with PIN.
2. Select Pay Bills.
3. Enter details or select a loaded option; enter amount.
4. Confirm.

### Send from Nedbank account to MobiMoney (Money App / Online Banking)

Option 1: Transact → Payment → Payment to mobile → amount and cellphone.

Option 2: Transact → Transfer → MobiMoney account → to/from as needed.

International cellphone transfers: not available. Recurring / future-dated transfers: not available. Dormancy: unused 6 months may get dormancy status.

## Security

- OTP and PIN stay on the customer’s phone / ATM — never in this chat.
- Lost or stolen phone / number change: call +264 81 959 2222.
- Sandbox does not operate live MobiMoney clearing.

## Related cellphone banking (not MobiMoney)

Cellphone Banking USSD for transactional accounts: `*140*001#`. Fees follow the customer’s package table in Products.

## Sandbox posture

Documented-gap live wallet. Quote published facts; route money movement demos to synthetic NED rails when the scenario is ASPSP, not wallet clearing.
