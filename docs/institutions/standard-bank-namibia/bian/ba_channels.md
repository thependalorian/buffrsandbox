---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: sb_bian_ba_channels
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: Cross Channel; Channel Specific; Servicing
institution: Standard Bank Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Manual synthesis from PayPulse guides and branch directory. Not a CBS.
source_files:
  - source_consumed/channels/paypulse_what_it_can_do.md
  - source_consumed/channels/paypulse_step_by_step.md
  - source_consumed/channels/branches_and_service_centres_2024.md
  - source_consumed/pricing/bank_charges_poster_2025.md
  - source_consumed/pricing/classic_account_2025.md
  - source_consumed/pricing/achiever_banking_2025.md
last_reviewed: 2026-11-09
embed: false
---

# Channels — Standard Bank Namibia

BIAN Business Area: Channels. How to bank, authenticate, and get help.

## Channel handoff summary

| Need | Channel |
|---|---|
| Everyday personal banking | Internet Banking or Standard Bank Namibia App |
| Business | Business Online |
| FX | FX Banking portal |
| Wallet without a Standard Bank account | PayPulse (`*140*6626#` or app stores) |
| Cash / Blue Voucher | Own ATM; branch |
| Open or change account | Branch or service centre |
| Fraud / lost card | Contact centre / fraud lines in Finance And Risk |
| Open banking (Buffr Sandbox) | `/ais` `/pis` `/cof` `/cop` with `institution_code=SB` |

## Cross Channel

### Party Authentication

Published customer logins: personal Internet Banking, Standard Bank Namibia App, Cellphone Banking, Business Online, FX Banking. Buffr Sandbox does not host these logins. Open-banking consent uses sandbox identity, not the bank's retail login.

### Entitlement and OTP / PIN rules for the assistant

- Never ask for PIN, OTP, CVV, or full card number in chat.
- Never ask the customer to confirm an OTP they received by SMS.
- Direct card-link and payment confirmation steps to PayPulse or the bank's own app.
- Fee quotes come from Products / Operations — channels only describe where to act.

## Channel Specific

### Internet Banking and App

Published benefits of electronic banking: flexibility across products, group scale, and 24/7 access without visiting a branch. Subscription fees for Online Banking, the Namibia App, and Cellphone Banking are Free on the 2025 Classic and Basic Blue brochures.

Typical customer actions: transfers, beneficiary payments, prepaid airtime and electricity, TV subscriptions, rates and taxes, statements, and balance enquiries. Per-transaction fees depend on the account brochure (Products).

### ATM

| Item | 2025 published fee |
|---|---|
| Own-ATM cash withdrawal | N$2.70 per N$100, min N$13.50 (Basic Blue: first three free per month) |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500, max N$35.00 |
| International ATM cash | N$62.50 + 3.20% of value |
| ATM mini statement | N$5.50 |
| Balance enquiry other-bank ATM | N$1.60 |

Blue Vouchers can be withdrawn at Standard Bank ATMs (PayPulse published capability).

### Branch and service centres

Illustrative Central Region points of representation:

| Name | Branch code | Type | Phone |
|---|---|---|---|
| Ausspannplatz | 82672 | Branch | 061 294 9500 |
| Eveline Street | 82972 | Service Centre | 061 294 9795/96 |
| Katutura | 82972 | Branch | 061 294 9200 |
| Klein Windhoek | 82372 | Service Centre | 061 236 801 |
| Grove Mall | 87472 | Service Centre | 061 294 4712 |
| Maerua Mall | 86872 | Branch | 061 417 900 |
| Okahandja | 84273 | Branch | 062 503 047 |
| Gobabis | 82072 | Branch | 062 562 074/5/6 |

Full national directory stays in source_consumed for curators. Quote the relevant town in answers.

### Cellphone Banking

Published as a free-subscription channel alongside App and Online Banking on 2025 brochures. Transaction fees follow the account's PAYT or bundled table.

### PayPulse (wallet)

PayPulse is the primary digital / wallet analogue for this pack.

**What it can do (published):**

- Send money to any mobile in Namibia, even if the recipient has no PayPulse account
- Link up to three debit or credit cards from any bank
- Buy airtime (MTC and TN Mobile, prepaid or contract)
- Pay bills (DStv, GOtv, BoxOffice, invoices, rates and taxes, and more)
- Pay parking by scanning a ticket
- Top up electricity with a meter number
- Pay merchants for goods and services
- Deposit or withdraw via PayPulse at Standard Bank branches or selected merchants (for example Pick n Pay, Woermann Brock)
- Send a Blue Voucher redeemable at Standard Bank ATMs

**How to start**

1. Install PayPulse from the App Store or Google Play, or dial `*140*6626#`.
2. Register with mobile number, name, surname, and email; confirm the SMS OTP on the bank's channel (never in this chat).
3. Create the PayPulse account. A Standard Bank transactional account is not required to register.

**How to link a card:** Profile → Add Card → name, card number, expiry, CVV → OTP on the bank's channel → card linked.

**How to send money:** Send Money → amount → mobile number → PayPulse account or linked card → confirm → send.

Sandbox fidelity: PayPulse facts are for RAG. Live wallet runtime is Documented-gap; seeded ASPSP money movement uses Buffr `/bank/SB/...` rails.

## Servicing

| Need | Action |
|---|---|
| General enquiries | Branch or published call centre 92860 / toll free 08000 28000 |
| Lost or stolen cards | 061 294 2136 (Achiever brochure 24-hour lost-card line) |
| Suspected fraud | 061 294 2136; never share OTP |
| Fee dispute | Quote 2025 poster or product brochure tables — never invent |
| Complaints | Bank's published complaints path; sandbox has no live case system |

### Full points of representation (published directory)

Use these tables to answer "where is the nearest branch / service centre".

#### Central Region

| Name | Branch code | Type | Address | Phone |
|---|---|---|---|---|
| Ausspannplatz | 82672 | Branch | 50 Rehobother Road, Windhoek | 061 294 9500 |
| Eveline Street | 82972 | Service Centre | Erf 74, Eveline Street, Greenwell Matongo, Katutura | 061 294 9795/96 |
| Katutura | 82972 | Branch | Shop No.19 Red Cross Shopping Centre Katutura | 061 294 9200 |
| Klein Windhoek | 82372 | Service Centre | Eastern Heights No 9, Bassingthwaighte Street, Klein Windhoek | 061 236 801 |
| Gobabis | 82072 | Branch | TAU Shopping Centre, Church Street | 062 562 074/5/6 |
| Grove Mall | 87472 | Service Centre | Erf 1004, Chasie Street, Kleine Kuppe | 061 294 4712 |
| Okahandja | 84273 | Branch | Erf 968 Martin Neib Avenue | 062 503 047 |
| Okuryangava | 82972 | Service Centre | Namica Shopping Centre Okuryangava | 061 294 4759 |
| Otjinene | 82072 | Service Centre | Otjinene Main Street | 062 567 661 / 567507 |
| Maerua Mall | 86872 | Branch | Erf 6566, Centaurus Road | 061 417 900 |
| Rehoboth | 80871 | Service Centre | Plot 172 Block B Rehoboth | 062 525 242 |
| Windhoek | 82372 | Branch | 261 Independence Avenue Windhoek | 061 294 4203 |

#### North-West Region

| Name | Branch code | Type | Address | Phone |
|---|---|---|---|---|
| Eenhana | 87072 | Service Centre | Erf 937 & 938, Greywall Complex, Eenhana | 065 263 288 |
| Okongo | 87072 | Service Centre | Okongo Complex, Shop 7, Main Road, Okongo | 065 288 599 |
| Oshikango | 86572 | Branch | Frans Indongo Complex, Main Rd, Oshikango | 065 264 629 |
| Ondangwa | 85972 | Branch | 178 Punyu Showroom, Main Road, Ondangwa | 065 240 336/7/8 |
| Oniipa | 85972 | Service Centre | OK Mini Market, Main Road, Oniipa | 065 246 393 |
| Omuthiya | 85972 | Service Centre | 5NDC Complex, Omuthiya | 065 244 101 |
| Ongwediva | 81171 | Branch | Shop 45 Maroela Mall, Ongwediva | 065 231 607 |
| Oshana | 81171 | Service Centre | Oshana Regional Mall, Ongwediva | 065 235 555 |
| Oshakati | 84873 | Branch | Frans Indongo Centre, Erf 1339 shop 9 Main road | 065 220 911 |
| Oshakati South | 84873 | Service Centre | Yetu Shopping Complex Sam Nujoma Rd, Oshakati | 065 221 421 |
| Okahao | 84873 | Service Centre | Shiyagaya shopping center, Erf 331, Okahao Main road | 065 252 148 |
| Outapi | 87172 | Branch | Unit 5, Outapi Town Square, Outapi | 065 251 593 |
| Opuwo | 87172 | Service Centre | No.5, Kaoko Business Centre, Main Rd, Opuwo | 065 273 439 |
| Okalongo | 87172 | Service Centre | Okalongo ODC, SME Park, Okalongo | 065 253 530 |
| Ruacana | 87172 | Service Centre | Oshiifo Town Square, Shop 3, Ruacana | 065 272 121 |

#### Coastal and North-Eastern

| Name | Branch code | Type | Address | Phone |
|---|---|---|---|---|
| Swakopmund | 2172 | Branch | C/o Sam Nujoma & Tobias Hainyeko Street | 064 412 500 |
| Walvis Bay | 2272 | Branch | C/o Sam Nujoma & 11th Rd | 064 201 1111 |
| Mondesa | 2172 | Service Centre | Erf 4079 Mandume Ndemufayo Street | 064 462 420 |
| Kuisebmund | 2272 | Service Centre | 21 Avenue Kuisebmund | 064 201 1240 |
| Henties Bay | 2172 | Service Centre | Jakkalsputz Str No 2 | 064 500 648 |
| Arandis | 2172 | Service Centre | Main Street 1225 Arandis | 064 510 412 |
| Karibib | — | Service Centre | Erf 61, Cnr Hidipo Hamutenya and 4th Street | 064 550 880 |
| Omaruru | — | Branch | Erf 84, Omaruru | 064 570 428 |
| Rundu | 85173 | Branch | Shop 4, Eugene Kakukuru Street | 066 265 900 |
| Katima Mulilo | 80672 | Branch | 328 Hage Geingob Drive | 066 254 511 |
| Nkurenkuru | 85173 | Service Centre | Erf 348, Nkurenkuru | 066 258 030 |
| Divundu | 85173 | Service Centre | Divundu Main Road | 066 257 859 |

#### Southern and Central North

| Name | Branch code | Type | Address | Phone |
|---|---|---|---|---|
| Keetmanshoop | — | Branch | C/o 5th Avenue & Hampie Plichta St | 063 223 274/5 |
| Luderitz | — | Branch | Bismarck street town centre | 063 202 316 |
| Mariental | — | Branch | 63 Hendrik Witbooi Avenue | 063 242 371 |
| Rosh Pinah / Aussenkehr | — | Branch / Service Centre | 24 Loot street Rosh Pinah | 063 274 428 |
| Otjiwarongo | 084573 | Branch | 29 A Hage Geingob Avenue | 067 302 051 |
| Grootfontein | 084073 | Branch | C/o Hage Geingob & Toivo Ya Toivo Street | 067 24 3051 |
| Tsumeb | 084773 | Branch | Erf 260, President Street | 067 220 956/7/8 |
| Outjo | 084673 | Branch | Hage Geingob Avenue 16 | 067 313 016 |
| Okakarara | 084573 | Service Centre | John Tjikuua Avenue | 067 317 907 |
| Otavi | 084473 | Service Centre | Erf 12, Union Street | 067 234 012 / 234 092 |
| Kamanjab | 084673 | Service Centre | 33 Koedoe street, Plot 190 | 067 330 196 |
| Khorixas | 084673 | Service Centre | Erf 221, Khorixas | 067 331 184 |
| Etemba Business Centre | 084573 | Service Centre | Shop 05, Libertine Amathila Street, Otjiwarongo | 067 304 191 |

## Example questions

- How do I open PayPulse without a Standard Bank account?
- What is the PayPulse USSD code?
- What are own-ATM versus other-bank ATM cash fees in 2025?
- Can the assistant ask for my OTP?
- Which branch code is Maerua Mall?
- Where is the Ongwediva branch and what is the phone number?
- Is there a service centre in Okuryangava?


## Servicing depth — contact patterns

| Scenario | First step | Second step |
|---|---|---|
| Cannot log in to App | Reset via bank channel; never share password here | Branch if locked out |
| Card swallowed at ATM | Call 061 294 2136; note ATM location and time | Branch for replacement N$202.50 |
| Wrong Blue Voucher recipient | Stop further sends; contact call centre 92860 | Branch dispute — SLA Documented-gap |
| Need proof of account | Request bank confirmation letter N$25.00 | Collect at branch |
| Business Online user locked | Business desk / Business Online support | Do not use personal IB credentials |

## Channel fees quick card (2025)

| Channel action | Typical fee cue |
|---|---|
| IB / App / Cellphone subscription | Free |
| PayPulse registration | Free to register; send fees per Blue Voucher / PayPulse guide |
| Own ATM cash (Classic) | N$2.70 per N$100 min N$13.50 |
| Digi Youth own ATM cash | N$8.20 flat per withdrawal |
| Other-bank ATM cash | N$7.20 + N$13.70 per N$500 max N$35 |
| Mini statement ATM | N$5.50 |
| Other-bank ATM balance enquiry | N$1.60 |

## Example questions (more)

- Card swallowed in Swakopmund — who do I call?
- Digi Youth own-ATM fee versus Classic?
- How do I get a bank confirmation letter and what does it cost?
- Business Online lockout — personal IB or business desk?


## PayPulse security reprint

- OTP only inside PayPulse.
- Up to three cards from any bank may be linked.
- Blue Voucher ATM cash-out is at Standard Bank ATMs.
- Selected merchant cash-in/out examples: Pick n Pay, Woermann Brock.
- Sandbox does not operate live PayPulse clearing.

## Digital subscription reprint

Online Banking, App, and Cellphone Banking subscriptions are Free on 2025 Basic Blue, Classic, Digi Youth, Pioneer, and Senior Transact tables. Transaction fees still apply per product.

## Own-ATM fee variants by product (channel quote)

| Product | Own-ATM published fee |
|---|---|
| Basic Blue | 3 free per month, then N$2.70 per N$100 min N$13.50 |
| Classic / Achiever / Savings | N$2.70 per N$100 min N$13.50 |
| Digi Youth / Pioneer | N$8.20 flat per withdrawal |
| Senior Transact | 2 free per month, then N$2.70 per N$100 min N$13.50 |
| Prestige | N$2.70 per N$100 min N$13.50 |
| Business Current | N$2.70 per N$100 min N$13.50 |

Other-bank ATM cash remains N$7.20 + N$13.70 per N$500 max N$35 across these brochures. International ATM cash remains N$62.50 + 3.20% across these brochures.

## PayPulse Blue Voucher bands (channel)

| Amount | Fee |
|---|---|
| N$0–N$500 | N$12.50 |
| N$501–N$2,000 | N$18.00 |
| N$2,001–N$4,000 | N$34.50 |
| N$4,001–N$5,000 | N$42.00 |

## GAP list

- Live PayPulse / IB / App hosting
- Full ATM estate map beyond points-of-representation directory
- Exact branch Saturday teller exceptions not on the POR extract

