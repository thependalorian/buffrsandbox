---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: fnb_bian_ba_channels
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: Channels
bian_service_domain: Channel Activity; Contact Center; ATM; Digital
institution: FNB Namibia
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Self-contained Buffr Sandbox BIAN BA pack. Facts copied from cited crawl/brochure text. Not a CBS. Not licensed advice.
source_files:
  - source_consumed/pricing/retail_pricing_guide_july_2025.md
  - source_consumed/pricing/business_pricing_guide_july_2025.md
  - source_consumed/channels/ewallet.md
last_reviewed: 2026-11-09
embed: false
---


# Channels — FNB Namibia

## Channel handoff summary

| Channel | Fidelity | Note |
|---|---|---|
| Open Banking AIS/PIS/CoF/CoP | Live API (sandbox) | `institution_code=FNB` |
| FNB App | Documented-gap runtime | Published how-tos and fees embedded |
| Online Banking | Documented-gap runtime | Published fees embedded |
| Cellphone Banking / USSD | Documented-gap runtime | *140*321# DigiPlus / eWallet flows published |
| ATM / Cardless | Documented-gap runtime | Fees and cardless App withdrawal N$14.50 per N$500 (retail highlight) |
| Branch / Contact Centre | Documented-gap runtime | Hours and premium numbers embedded |
| eWallet | Documented-gap runtime | Full how-to in whatsapp_banking.md (digital analogue) and below |
| CashPlus / Cash@Till | Documented-gap runtime | Fee bands in ba_products |

## Cross Channel

### Authentication

Published App guidance: update login details (username, biometric enable/disable, password); update card limits (local ATM daily/monthly; POS daily/monthly); Geo Payments; change transaction limits. Biometric and password controls are Documented-gap in sandbox (no FNB IdP).

### Entitlement

EPO vs PAYU changes which electronic transactions are free. Private Clients / Private Wealth and Premium Helpdesk numbers are relationship-tier channels, not sandbox entitlements.

## Channel Specific

### eBranch / FNB App / Online Banking

Retail guide: bank anytime with the FNB App; free swipes on EPO; free own-account transfers on EPO; report unauthorised transactions; set inContact alert thresholds. Online Banking third-party payment fee N$8.00 (standard). App / Cellphone / GeoPayments third-party PAYU N$5.00; Future/Student/Senior N$3.50.

Self-service / digital hubs published: Aussenkehr, Ausspannplatz, Digital Hub (Parkside), Khomasdal, Wernhil Park. Digital Hub (Parkside) hours: Monday to Friday 08h00–19h00; Saturday 08h00–14h00 (retail self-service block).

### ATM

FNB ATM cash withdrawal commonly N$14.50 per N$500 (aligned cardless fee). Non-FNB ATM N$7.20 + N$13.70 per N$500 (max N$35). App cardless withdrawal highlight: N$14.50 per N$500. DigiPlus cardless N$13.50 per N$500. Mini statement print N$1.00 per page. Balance enquiry on FNB ATM view Free; other bank ATM balance enquiry N$1.60.

### Branch

Consultant-assisted payment / transfer / cash often N$109.00 (+ % where published). Stop payment consultant-assisted N$167.00 (personal standard). Branch phones route via Contact Centre agents.

### Cellphone Banking / USSD

Cellphone Banking subscription Free. DigiPlus / eWallet USSD: *140*321#. eWallet receive path: *140*392# (product page). Airtime top-up without airtime: *140*999# then access eWallet. Prepaid airtime via cellphone often N$2.60 (DigiPlus airtime N$2.10).

### Wallet — eWallet

Send Money to any valid Namibian cellphone number; funds available instantly; recipients need not withdraw all at once; any cellphone model. Daily send limit N$5,000 per day per channel. eWallet balance capacity N$5,000. Cannot Send Money from FNB Credit Card Accounts. Reversal fee N$25.00. Fee table in ba_products and whatsapp_banking.md.

Ways to send (published): Cellphone Banking, Online Banking (Once Off Payment PIN + OTP), ATM (card + PIN), FNB App (Send Money to eWallet).

Receive cash: SMS notification → *140*392# → Get Cash → temporary ATM PIN valid 4 hours → ATM eWallet Services → cellphone number + temporary PIN → choose amount → end or cancel before leaving ATM.

## Servicing

### Contact Centre

Retail guide hours: Monday–Friday 07h00–22h00; Saturday and Sunday 08h00–22h00.

Business guide hours: Monday–Friday 07h00–22h00; Saturday and Sunday 08h00–14h00.

### Dual-publish — weekend Contact Centre close

Retail personal guide lists weekend close 22h00; Business guide lists weekend close 14h00. State both; prefer the guide matching the audience (personal vs business).

Main Contact Centre number published with business guide notes: 061 299 2222. Commercial Transact Queries email is published on the Business Pricing Guide (do not invent alternate addresses).

Premium Banking telephone numbers:

| Desk | Number |
|---|---|
| Private Clients Parkside Windhoek | +264 61 299 7487 |
| Private Wealth Parkside Windhoek | +264 61 299 7358 |
| Premium Helpdesk | +264 61 299 2838 |

### Branch network (published list)

Aranos, Eenhana, Gobabis, Grootfontein, Grove Mall, Henties Bay, John Meinert, Karasburg, Karibib, Katima Mulilo, Katutura, Keetmanshoop, Lüderitz, Maerua Mall, Mariental, Nkurenkuru, Northern Industrial, Okahandja, Okahao, Okakarara, Okongo, Omaruru, Omuthiya, Ondangwa, Ongwediva, Opuwo, Oranjemund, Oshakati, Oshikango, Otavi, Otjiwarongo, Outapi, Outjo, Prosperita, Rehoboth, Rosh Pinah, Rundu, Swakopmund, Tsumeb, Walvis Bay, Windhoek Main.

## Example questions

- How do I open DigiPlus on USSD?
- What are Contact Centre hours on Saturday?
- Premium Helpdesk number?
- eWallet daily send limit?
- App cardless withdrawal fee?
- Can I send eWallet from a credit card?
- Third-party payment fee on Online Banking?
- Which self-service branches are listed?

## GAP list

- Live FNB App / Online Banking / ATM host integration: Documented-gap.
- Exact card-stop shortcode beyond Contact Centre: confirm on fraud pack (ba_finance_and_risk_management).
- Full ATM locator dataset: not embedded (branch name list only).

## App capabilities (Retail Guide highlights)

Published App education blocks embedded as channel facts (not sandbox features):

- Change Transaction Limits on the App.
- Geo Payments for location-aware payment flows as marketed.
- Make payment to other banks from digital channels (fees in ba_products).
- Safe from fraud: report unauthorised transactions; configure inContact triggers.
- Update Login Details: username, biometric authentication enable/disable, password.
- Update card limits: local ATM daily and monthly; POS daily and monthly.
- Perform withdrawals on FNB ATMs without a debit card by using the FNB App for N$14.50 per N$500.

## Cellphone Banking detail

- Subscription: Free on standard personal pricing.
- DigiPlus onboarding USSD: *140*321# → ID, name, T&Cs, PIN → DigiPlus Kiosk verification with ID.
- eWallet send via Cellphone Banking: dial *140*321# → PIN → Send Money → eWallet → select source account → amount → confirm → optional ATM PIN to receiver.
- eWallet receive: SMS → *140*392# → Get Cash → temporary ATM PIN (4 hours) → ATM eWallet Services.
- Airtime without airtime balance: *140*999# then return to eWallet.
- Mini statement on Cellphone Banking: Free.
- Balance enquiry on Cellphone Banking and FNB App: Free.

## Online Banking detail

- Third Party Payments: N$8.00.
- Send Money via Online Banking: Once Off Payment (PIN) path; enter OTP; select source account.
- Email statements: Free monthly on standard table.
- Beneficiary notification email: N$1.35 where scheduled payment notification fees apply.

## ATM detail

- Insert card and PIN to Send Money from ATM (eWallet).
- Cardless cash withdrawal via App: N$14.50 per N$500 (retail highlight).
- DigiPlus cardless: N$13.50 per N$500.
- CardWise: first three FNB ATM withdrawals free.
- BankWise EPO: withdraw up to N$1,000 free at local FNB ATM / CashPlus / Cash at Till.
- Gold EPO: up to N$2,000 free.
- Platinum EPO: up to N$5,000 free.
- Private Wealth: unlimited free withdrawals at local FNB ATM, CashPlus or Cash at Till (published benefit).
- Mini statement print: N$1.00 per page.
- eWallet ATM withdrawals: first free, then N$14.00 per withdrawal.

## Branch and self-service detail

Consultant-assisted payment, transfer, and many cash services use N$109.00 base (+ percentage tiers where published). Stop payment consultant-assisted N$167.00 personal standard; business guide lists consultant-assisted stop payment N$160.00 — dual-publish by audience.

Self-service branches named: Aussenkehr, Ausspannplatz, Digital Hub (Parkside), Khomasdal, Wernhil Park. Digital Hub hours Monday–Friday 08h00–19h00; Saturday 08h00–14h00.

Typical full-service sales/teller pattern from website chrome is not re-copied here; use Contact Centre for live hours confirmation when a specific branch differs (Karibib / Okakarara / Omaruru / Rosh Pinah teller exceptions appear in older website extracts — treat as GAP unless re-verified).

### GAP — per-branch teller exceptions

Pricing guides list branch names but not full teller exception tables. Do not invent branch-level hour exceptions.

## Contact Centre depth

All branch telephone numbers are managed by Contact Centre agents (retail and business guides). Extended hours support queries. Premium Banking telephone table:

| Desk | Code | Number |
|---|---|---|
| Private Clients Parkside Windhoek | +264 61 | 299 7487 |
| Private Wealth Parkside Windhoek | +264 61 | 299 7358 |
| Premium Helpdesk | +264 61 | 299 2838 |

Business commercial queries: 061 299 2222 and the Commercial Transact Queries address printed on the Business Pricing Guide.

## Channel fees quick board

| Channel action | Fee cue |
|---|---|
| App / Cellphone third-party PAYU | N$5.00 |
| Online Banking third-party | N$8.00 |
| ATM third-party | N$14.50 |
| Instant Pay | N$30.00 |
| App cardless ATM withdrawal | N$14.50 per N$500 |
| Cellphone Banking subscription | Free |
| eWallet send N$20–N$500 App | N$12.00 |
| eWallet send N$20–N$500 Cellphone | N$10.00 |

## Example questions (extended)

- How do I send eWallet from Online Banking?
- What USSD does a recipient dial?
- Digital Hub Saturday hours?
- Private Wealth desk number?
- App cardless fee?
- Is Cellphone Banking subscription free?
- Gold EPO free ATM withdrawal amount?

## Embedded lifestyle channel fees (Retail Pricing Guide July 2025)

| Item | Gold PAYU | Gold EPO | Platinum PAYU | Platinum EPO | Private Clients EPO | Private Wealth EPO | Senior Fee Saver |
|---|---|---|---|---|---|---|---|
| Monthly Account Fee | N$53.00 | N$172.00 | N$83.00 | N$240.00 | N$315.00 | N$630.00 | Free |
| Local debit swipe | Free | Free | Free | Free | Free | Free | Free |
| FNB ATM cash | N$14.50 per N$500 | Up to N$2,000 free | N$14.50 per N$500 | Up to N$5,000 free | Up to N$8,000 free | Free | N$14.50 per N$500 |
| Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) | Same | Same | Same | Same | Same | Same |
| FNB Branch cash | N$109.00 + 4.00% | Same | Same | Same | Same | Same | Same |
| Cashback POS | N$3.50 | Free | N$3.50 | Free | Free | Free | N$3.50 |
| Internal DO | N$2.00 | Free | N$2.00 | Free (EPO paragraph; cell blank) | Free | Free (EPO paragraph) | N$2.00 |
| External DO | N$31.00 | Free | N$31.00 | Free (EPO paragraph; cell blank) | Free | Free (EPO paragraph) | N$31.00 |

## Embedded transmission / DigiPlus channel fees

| Item | CardWise Zero | BankWise PAYU | BankWise EPO | LifeStart | Future | DigiPlus |
|---|---|---|---|---|---|---|
| Monthly Account Fee | Free | N$19.00 | N$94.00 | N$7.00 | Free | Free |
| Local debit swipe | Free | Free | Free | Free | Free | — |
| FNB ATM | First 3 free | N$14.50 per N$500 | Up to N$1,000 free | Up to N$1,000 free | Up to N$1,000 free | Cardless N$13.50 per N$500 |
| Non-FNB ATM | N$7.20 + N$13.70 per N$500 (Max N$35) | Same | Same | Same | Same | — |
| Cashback POS | Free | N$3.50 | Free | N$3.50 | N$3.50 | — |
| Internal DO | N$2.00 | N$2.00 | Free | N$2.00 | N$2.00 | — |
| External DO | N$22.00 | N$22.00 | Free | N$22.00 | N$22.00 | — |
| App/Cellphone transfers | — | — | — | — | — | Free |
| 3rd party App/Cellphone | — | — | — | — | — | Free |
| Instant Pay | — | — | — | — | — | N$30.00 |
| DigiPlus airtime / electricity / DStv | — | — | — | — | — | N$2.10 / Free / N$4.10 |

DigiPlus USSD start path published: *140*321#.

## eWallet channel board

| Item | App / Online / ATM | Cellphone Banking |
|---|---|---|
| Send N$20–N$500 | N$12.00 | N$10.00 |
| Send N$501–N$2,000 | N$15.00 | N$13.00 |
| Send N$2,001–N$4,000 | N$30.00 | N$28.00 |
| Send N$4,001–N$5,000 | N$40.00 | N$38.00 |
| Daily send limit | N$5,000 per channel | Same |
| Max balance | N$5,000 | Same |
| Recipient Get Cash USSD | *140*392# | Temporary PIN 4 hours |
| Airtime top-up if no airtime | *140*999# | — |
| eWallet ATM withdrawal | First free, then N$14.00 | — |
| eWallet POS/CashPlus withdrawal | Free | — |
| Reversal | N$25.00 | — |
| Credit card as send source | Not allowed | — |

## Standard channel pricing reprint

| Item | Fee |
|---|---|
| Third-party payments FNB ATM | N$14.50 |
| Third-party payments Online Banking | N$8.00 |
| Third-party App/Cellphone/GeoPayments PAYU | N$5.00 |
| Third-party App/Cellphone Future/Student/Senior | N$3.50 |
| Instant Pay | N$30.00 |
| DStv and Box Office (standard) | N$2.60 |
| Consultant-assisted payment at branch | N$109.00 + 1.25% (max N$500) |
| Consultant-assisted stop payment | N$167.00 |
| Electronic payment recall | N$250.00 |
| Prepaid airtime (standard digital) | N$2.60 |
| Prepaid electricity (standard digital) | Free |
| Cellphone Banking subscription | Free |

## Contact reprint

| Desk | Number |
|---|---|
| Contact Centre | 061 299 2222 |
| Card cancellation (branch chrome) | 061 299 2999 |
| Premium Helpdesk | +264 61 299 2838 |
| Private Clients Parkside | +264 61 299 7487 |
| Private Wealth Parkside | +264 61 299 7358 |

## GAP list

- Per-branch teller exception hours beyond Digital Hub published hours
- Full national branch register beyond guide-named self-service branches
- Live eWallet / App hosting

## Channel worked examples

| Question | Answer |
|---|---|
| DigiPlus USSD | *140*321# |
| eWallet Get Cash USSD | *140*392# |
| Gold PAYU monthly | N$53.00 |
| Gold EPO monthly | N$172.00 |
| Platinum EPO free ATM amount | Up to N$5,000 |
| BankWise EPO monthly | N$94.00 |
| eWallet send N$800 App | N$15.00 |
| eWallet send N$800 Cellphone | N$13.00 |
| Temporary ATM PIN lifetime | 4 hours |
| Card cancellation number | 061 299 2999 |

## Authentication refuse list

Never collect OTP, Cellphone Banking PIN, temporary ATM PIN, password, CVV, or full card number in chat. eWallet temporary PIN is only for the FNB ATM session.

## Digital Hub hours reprint

Monday–Friday 08h00–19h00; Saturday 08h00–14h00 (published Digital Hub / Parkside self-service framing). Confirm other branch hours via Contact Centre 061 299 2222 when not on the guide extract.

Self-service branches named in guides include Aussenkehr, Ausspannplatz, Digital Hub (Parkside), Khomasdal, and Wernhil Park. Contact Centre 061 299 2222 routes branch telephone queries. Card cancellation chrome also lists 061 299 2999.

## eWallet Send Money channel board (July 2025)

| Amount | App / Online / ATM | Cellphone Banking |
|---|---|---|
| N$20–N$500 | N$12.00 | N$10.00 |
| N$501–N$2,000 | N$15.00 | N$13.00 |
| N$2,001–N$4,000 | N$30.00 | N$28.00 |
| N$4,001–N$5,000 | N$40.00 | N$38.00 |

