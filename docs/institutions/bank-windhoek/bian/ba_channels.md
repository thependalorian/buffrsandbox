---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
doc_id: bw_bian_ba_channels
tier: tier_a_digital_channels
audience: personal
topic_code: digital_channels
bian_business_area: Channels
bian_service_domain: Cross Channel; Channel Specific; Servicing; Distribution; Information Providers
handoff: Contact Centre 061 299 1200 or nearest branch; business desk; CIB relationship manager as sectioned
surface_id:
  - surface.knowledge_answer
  - surface.out_of_app_guidance
  - surface.confirmation_letter
  - surface.proof_of_payment
  - surface.alertme_queue
source_note: Curated BIAN Business Area Channels - manual synthesis from BW crawl pages (mobile app, mobile app FAQ, internet banking, cellphone banking, business digital services, iBank login, branch and ATM finder, contact pages)
source_files:
  - personal_pages_personal_bank_services_bank_windhoek_mobile_app_aspx.md
  - personal_pages_faq_mobileappfaq_aspx.md
  - personal_pages_find_a_branch_or_atm_aspx.md
  - personal_pages_personal_bank_services_cellphone_banking_aspx.md
  - personal_pages_personal_bank_services_internet_banking_aspx.md
  - personal_pages_personal_digital_services_aspx.md
  - business_pages_business_digital_services_aspx.md
  - business_pages_business_services_internet_banking_internet_banking_aspx.md
  - personal_login_aspx_returnurl_2f.md
  - personal_pages_applyonline_aspx.md
  - personal_contact.md
  - personal_contact_add_to_cart_5019201.md
  - personal_lists_contact_20form_newform_aspx.md
  - personal_lists_contact_20form_newform_aspx_source_2f.md
  - personal_lists_contactme.md
  - personal_lists_contactme_allitems_aspx.md
  - personal_lists_contactme_newcontactform_aspx.md
  - personal_lists_contactme_newcontactform_aspx_source_2fpages_2fcontactme_submitted_aspx.md
  - source_consumed/fees_poster/FeesandCharges_2026-06-25.pdf
  - 00_bian_routing_and_handoff.md
crawled_at: 2026-11-08
currency_code: NAD
legal_basis: ETA_4_2019
chunk_hint: heading; FAQ Q+A together; tables whole; 300-500 tokens
embed: true
curated: true
curation_status: complete_with_gaps
---
# Channels - Bank Windhoek

BIAN Business Area: **Channels**. Customers hear channel names only: Mobile App, Internet Banking (iBank), Cellphone Banking, EasyWallet, AlertMe, ATM, branch, Customer Contact Centre.

Source pages were crawled in 2025 and 2026, with a Nov 2026 live check of the fees PDF and Cellphone Banking FAQ. Fee amounts below are the **current column** of the Fees and Charges poster dated **25 June 2026** (live PDF CreationDate 2026-06-25). When a runtime config value exists it wins over this file.

Account feature bullets that list "access to Mobile App, Cellphone Banking, Internet Banking" live in `ba_products.md` under Current Account. Do not repeat account tables here.

Curation status: **complete_with_gaps**. P0 expanded; Nov 2026 web pass closed E-Secure, confirmation-letter behaviour, TN Mobile (not live), AlertMe prerequisite. Remaining items are finder-only or unpublished NAD amounts.

## Channel handoff summary

| Customer need | Answer from corpus, then route |
|---|---|
| Register or log in to the Mobile App | Explain steps. Branch for card relink, phone-number update, device link limits. Contact Centre for stolen device or duplicate registration. |
| Any step that needs a PIN or OTP | The app shows its own secure PIN or OTP screen. The assistant never asks for, reads, repeats or stores a PIN, OTP or password in chat text. |
| ATM or USSD action (cash, cardless withdrawal, `*140*295#`) | Guide only. The assistant does not execute ATM or USSD actions. |
| Branch or ATM location and hours | Branch and ATM finder on the Bank Windhoek website; published branch hours below. |
| Business or corporate digital channel | Business banking desk or branch; CIB relationship manager. Contact Centre for routing. |
| Suspected fraud, stolen phone, unknown transaction | Contact Centre 061 299 1200 immediately (published as 24 hour). |

## Cross Channel

### Party Authentication

BIAN purpose: prove who is using a channel. Bank Windhoek authentication differs by channel.

#### Mobile App registration and login

- Registration needs a smartphone, the Bank Windhoek Personal Account number, an active bank card, the card PIN, a valid email address and access to that mailbox.
- Registration screen flow (as published): Register With Account and card PIN, capture account number, capture card number, card expiry date and card PIN, capture the one-time PIN (OTP) sent by SMS, capture email address, choose and confirm a password, accept Terms and Conditions, capture the OTP sent by email, tap Login, enter the password, then optionally enable biometrics.
- The SMS OTP goes to the cellphone number held on the account. Customers who changed number must update it at a branch before registering. Updating it also enables AlertMe notifications.
- Login uses the chosen password. Biometric login (fingerprint or facial recognition stored on the phone) is optional and is offered during registration and password reset. It can be switched on later in Settings from the app menu. Tap once on the login screen to use biometrics.
- Biometric login needs Android 8 or above, or iOS 10.0 or above, on a device that supports biometric authentication.
- Forgotten password: on the login page swipe up for the username and password screen, tap "forgot password" and follow the prompts. Biometric login removes the need to remember a password.
- Security tip (published): the app uses the biometrics stored on the phone. Do not give other people biometric access to the phone or they get access to the Mobile App account.

#### OTP and PIN rules for the assistant

- OTP and card PIN are collected only on bank-controlled app screens or in the Bank Windhoek login flows. They never appear in the conversational stream.
- If a customer types a PIN, OTP or password into chat, the assistant does not repeat it, does not use it, and tells the customer to keep those details private and use the secure app screen.
- Registration errors and fixes (published):

| Message or issue | Reason and fix |
|---|---|
| "Invalid account number" | No active card is linked to the account number captured. Contact the branch to relink the card or order a new card if the old one expired. |
| "Duplicate request" | Already registered. Use the login option or call the Customer Contact Centre on 061 299 1200. |
| "Username is already taken" | The email address was already used to register. Call 061 299 1200. |
| OTP not received after 4 or more minutes | Tap resend and wait for the second OTP, or call 061 299 1200. |

#### Card and PIN confirmation on payments

- When a customer makes a once-off payment or loads a beneficiary, the app displays the customer's cards and asks the customer to authorise with the card PIN. This stops someone holding a stolen phone from paying unknown accounts.
- This card-plus-PIN step is rendered by the app on its own surface. See `surface.pay_confirmation` in `BIAN.md`. The assistant prepares the draft. The customer commits with the PIN outside the chat.

#### Internet Banking (iBank) login

- The iBank login page asks for username, password and a One-Time PIN (OTP) from the E-Secure Token. Options on the page: Manage Access, "My token is out of sync", "My token is locked", "I forgot my password", "How to obtain One-Time PIN (OTP) from E-Secure Token", and a Flexi Token Guide.
- The E-Secure Token adds a layer of security by authenticating identity before login. AlertMe sends an SMS or email when a customer logs on to Internet Banking.
- Marketing copy for Internet Banking also lists Facial Recognition and dual authorisation as security features.
- Token replacement fee on the poster: N$1,030.00 (individual clients; penalty 12.3).
- **E-Secure Token** (iBank optional hardware OTP device; Internet Banking Terms and Conditions §1.6 and iBank Manage Access page):
  - Optional extra login factor: Token PIN on the device generates a once-off E-Secure Code used with username/password.
  - Once activated, login requires the token code.
  - Keep token and Token PIN separate and secret; notify the bank immediately if lost, broken or compromised.
  - Battery is irreplaceable; request a replacement token when defective (fee above).
  - iBank password-reset / Manage Access options: **My token is out of sync** and **My token is locked** — enter username and a current OTP from the token. If the customer cannot generate an OTP, call Contact Centre 061 299 1200.
  - Closed GAP: published E-Secure facts replace the missing “Flexi Token Guide” crawl page.

#### Cellphone Banking (USSD) authentication

- Limited access registration: dial `*140*295#`.
- Full access registration: visit a branch with a valid Namibian ID or Passport.
- The EasyWallet wallet is protected with a PIN set through the Cellphone Banking (USSD) channel. The assistant never asks for that PIN.
- Guide only. The assistant does not run USSD sessions.

#### Published security guidance (for authentication questions)

- Bank Windhoek will never ask a customer to provide personal or account information over email, SMS or telephone. Do not respond to such messages even when they look authentic.
- Always use the bank's E-Secure token and sign up for AlertMe.
- Keep antivirus, firewall, operating system and browser up to date. Avoid banking at wireless hot spots or internet cafes. Open online banking only through the bank's main website, not through links in emails or messages.
- Monitor the account and report suspicious activity immediately. Save the Customer Contact Centre number (061) 299 1200 on the phone.
- Vishing (fraudsters calling as bank officials) is covered in the fraud warning page. Fraud content is curated under Finance And Risk Management (`ba_finance_and_risk_management.md`). Link from here for channel questions.

### Customer Access Entitlement

#### Devices and profiles (Mobile App)

- Up to 5 devices can be loaded on one profile.
- Login from another device with the original credentials works. The app prompts the customer to validate the card and PIN on the new device.
- A device can be linked to a maximum of two profiles. To link more profiles to a device, visit a branch.
- Switch Accounts on the login page supports several profiles on one phone, for example a family member on the same handset. Choosing it returns to the registration or login steps.
- Stolen or lost phone: login details are still required to open the app. Call the Customer Contact Centre on 061 299 1200 immediately to de-link the device. See `surface.out_of_app_guidance`.
- "Unauthorized to view this account" on the dashboard: visit a branch to confirm the customer is authorised to transact on that account.

#### Who can use each digital channel

| Channel | Eligibility (as published) | Cross-reference |
|---|---|---|
| Internet Banking (personal) | Current, Savings or Transaction Account at Bank Windhoek | Products: Current Account, savings |
| Mobile App | Any Bank Windhoek personal account with an active linked card, PIN, and a cellphone number updated at a branch | Products: Current Account |
| Mobile App (business) | Only Sole Proprietors with an active card. Other business types cannot register. A Business Mobile App is announced as "available soon". | `ba_products.md` business sections |
| Cellphone Banking | Savings, Cheque or Transactional Account | Products |
| EasyWallet receive | Anyone with an MTC cellphone number | See EasyWallet below |
| EasyWallet send | Savings, Cheque or Transactional Account linked to Cellphone Banking or the Mobile App | See EasyWallet below |
| AlertMe | Customers with a Bank Windhoek Debit or Credit Card | See AlertMe below |
| Internet Banking for business | Business with a Current, Savings or Transaction Account; prerequisite a valid Namibian ID or Passport | See business iBank below |

Note on a source conflict: the Mobile App marketing page says any Bank Windhoek account with an updated cellphone number. The FAQ is stricter and states an account with a linked active card and PIN is required. A customer with no card-linked account cannot register and should speak to a branch consultant. Use the FAQ rule.

### Transaction Authorization

- Money actions in the app need card plus PIN authorisation on an app-rendered surface. Dual authorisation is a published iBank security feature for business use.
- Instant non-personalised card: a customer who opens an account in branch can take an instant card, use it at Point of Sale straight away, and register for the Mobile App immediately without waiting for a personalised card.
- Transaction limits can be managed in the app: open the main menu (floating Bank Windhoek button, or swipe left to right on the accounts dashboard) to add Private and Public Beneficiaries, enable or disable biometrics, and manage transaction limits. GAP: no limit amounts are published on these pages.
- General published advice from the fraud page: do not keep high transaction limits.

### Session Dialogue, Contact Handler and Party Routing

- Where the assistant cannot execute (ATM, USSD, branch-only, business, CIB) it explains from the corpus and then routes the customer using the table in "Channel handoff summary" and `00_bian_routing_and_handoff.md`.

### Channel Activity History, Processing Order and Customer Workbench

- Mobile App transaction history shows past transactions per account. Beneficiary payment history is under Menu, Beneficiaries, choose the beneficiary, View Payment history, which lists previous payments with status.
- In-app notifications: the bank sends in-app notifications about recent transactions, new features, latest communications and system alerts. Customers can switch them off in phone settings. Android: Settings, Apps, Bank Windhoek Mobile App, Notifications, turn off Show notifications. iOS: Settings, Notifications, Bank Windhoek Mobile App, turn off Allow Notifications. The bank says it uses this channel for critical updates and security tips, so leaving them on is recommended.
- AlertMe is the SMS channel for card activity. See AlertMe below.

## Channel Specific

### eBranch Operations

BIAN purpose: bank's electronic branch channels. This section holds Mobile App, Internet Banking and Apply Online.

#### Mobile App

Positioning (as published): a pocket-sized banking partner with 24/7 access.

Features:

- Check balance, view transaction history and monitor account activity at any time.
- Transfer funds between linked accounts.
- Once-off beneficiary or third-party payments, prepaid electricity purchases and airtime top-ups.
- Add and manage beneficiaries. Beneficiaries can be Private or Public (via the main menu).
- Stamped confirmation letter delivered by email from the app.
- Give Notice or Early Redemption on deposits or loans (marketing text). Notice withdrawal steps are below.
- Custom account statements.
- Share account details, rename accounts, MTC and TN Mobile airtime, prepaid water, EasyWallet send, withdrawal instructions for a Capricorn Asset Management (CAM) account.
- Payments to participating banks in South Africa.

Compatibility: Android, Huawei and Apple (iOS) smart devices. Minimum Apple iOS 10 and Android 8. Older versions can still download the app but the experience is not optimal. Download from the Apple App Store, Google Play Store or Huawei App Gallery.

Fees (current column, poster 25 June 2026, individual clients):

| Item | Fee |
|---|---|
| Monthly subscription | Free |
| Beneficiary and third-party payments | N$15.50 |
| Inter-account transfer | N$4.60 |
| MTC Prepaid top-up | N$1.10 |
| MTC Contract top-up | N$1.10 |
| Prepaid electricity purchase | N$1.10 |
| EasyWallet send money N$0.00-N$500.00 | N$14.00 |
| EasyWallet send money N$501.00-N$1,000.00 | N$28.00 |
| EasyWallet send money N$1,001.00-N$4,000.00 | N$41.50 |
| Pay2Phone | N$8.50 |

Package accounts can waive or bundle some of these fees. See `ba_products.md` Current Account sections. GAP: Pay2Phone is listed on the poster with no matching product page in the crawl.

##### Mobile App how-to (FAQ Q+A)

**Where is the main menu?** Tap the floating action button (the Bank Windhoek icon) or swipe left to right on the accounts dashboard. The menu holds Beneficiaries, Settings (biometrics, transaction limits) and Instructions.

**Can I rename an account?** Yes. Accounts screen, tap the account, Account Settings (next to Transaction history), tap the editing pen, enter the new name, Save.

**How do I share my bank account details?** Accounts screen, tap the account, Account Settings, tap the share icon top right, choose a sharing method.

**How do I request a stamped Bank Account Confirmation letter?** Select the account, Account Settings, Send Bank Confirmation Letter, capture the email address, confirm. Available in the App without a branch visit. App fee is **reduced compared to in-branch** (Mobile App FAQ); **resend is free** in the App while the letter period is still valid. Receivers can validate letters on the Bank Windhoek confirmation-letter validation site (account number + reference). Surface: `surface.confirmation_letter`. Retail fees poster lists **Balance certificate N$76.50** (section 5.11) but does **not** list a separate “Bank Confirmation Letter” line — do not invent an App NAD amount. Capricorn Private Wealth fees 2026/2027 list Bank Confirmation Letter **N$33.50** for CPW clients only. If a retail customer needs the exact App charge on their profile, Contact Centre 061 299 1200.

**How do I resend a stamped Bank Confirmation letter?** Resend is free in the app while the letter is still valid. Select the account, Account Settings, Send Bank Confirmation Letter, choose the earlier letter listed below the red "Resend Bank confirmation letter" button, capture the email address, confirm.

**How do I resend a proof of payment (POP)?** Surface: `surface.proof_of_payment`.
- Payment within the last 30 days: Accounts screen, select the account, tap the transaction in history, Send Proof of Payment, capture the email address, Confirm.
- Payment older than 30 days: Menu, Beneficiaries, choose the beneficiary paid, View Payment history, choose the payment, capture the email address, Send.

**How do I see payments made to a beneficiary?** Menu, Beneficiaries, choose the beneficiary, View Payment history.

**How do I buy airtime?** Buy (bottom of the screen), Mobile (top left), choose the account to pay from, choose the provider (MTC or TN Mobile), capture the amount, capture the recipient number or pick it from the phonebook, add a reference, confirm.

**How do I buy prepaid water?** Buy, Water, choose the paying account, capture the amount, meter number and recipient name, confirm.

**How do I get statements?** Select the account, Statement (next to Account Settings), choose the statement, download or email. If none are listed, visit a branch to sign up for end-of-month electronic statements. E-statements are a free service (poster: E-statement Free).

**How do I give notice on a Notice investment (7, 14, 21, 32, 60 or 88 days)?** Select the account, Account Settings, Manage Notices, Give Notice, capture the To account, withdrawal date, partial or full withdrawal and amount, confirm. Check the pending notice on the Manage Notices screen to see remaining days before payout. Surface: `surface.notice_form`. Notice product terms and penalties live in Products under Deposits. GAP: no early-redemption penalty is published on these channel pages.

**How do I withdraw from a Capricorn Asset Management (CAM) account?** Menu, Instructions, Create New Instruction, Investment Withdrawal, choose the CAM account, choose the To account, capture the amount, Submit. CAM product facts are curated under Customers and Products. The assistant explains and routes. It does not execute.

**Can I pay a bank in South Africa from the app?** Yes. Participating banks currently listed: ABSA, FBC Fidelity, FirstRand (FNB, RMB, Wesbank), Nedbank, People Bank, Permanent Bank and Standard Bank. Cross-border detail and disclosure rules sit under Operations (`surface.cross_border`). Do not name banks outside this list.

**What changed in EasyWallet on the app?** No beneficiary has to be created in advance. The app can read the phone book (plus icon beside the phone number field) to pick the recipient. A customer can also move funds from an EasyWallet account to a Bank Windhoek transactional account. If the transfer does not work, visit a branch.

**Why does the app show my cards on a once-off payment?** The card and PIN step authorises the payment. See Party Authentication.

**Can I use a business account?** Only Sole Proprietors with an active card. See eligibility table.

**I do not have an account with a card. Can I register?** No. Speak to a branch consultant.

**Why take an instant non-personalised card when opening an account?** It works at Point of Sale straight away and allows immediate Mobile App sign-up. Benefits are similar to the personalised card.

#### Internet Banking (iBank) - personal

- Positioning: security and convenience of managing finances from home or office.
- Features: friendly interface; international payment requests and foreign exchange services; Facial Recognition, dual authorisation and recorded transactions; transfer funds, print statements and set up notifications.
- Eligibility: Current, Savings or Transaction Account at Bank Windhoek.
- Fees (individual, current column): monthly subscription Free; beneficiary and third-party payments N$15.50; inter-account transfer N$4.50; near real time transactions N$30.00; EasyWallet send money as in the Mobile App table above. iBank recall fee N$331.50 (section 12.12).
- Contact for Internet Banking queries: +264-83-299 0350. General Contact Centre numbers are under Servicing.

#### Internet Banking (iBank) - business

Audience: business. If the customer needs to open or operate this outside the consumer app, guide them to the business banking desk or branch. Contact Centre for routing.

- Easy-to-use interface; global payments and foreign exchange; Facial Recognition and dual authorisation to mitigate fraud; transfer between accounts, electronic payments and statement printing; customised reporting with Bureau and Batch Statement Services to sync with accounting systems; real-time notifications of access and activity on the iBank profile.
- Eligibility: business with a Current, Savings or Transaction Account. Prerequisite: valid Namibian ID or Passport.
- Fees (current column): Corporate monthly subscription N$211.50; Non-Profit Organisation monthly subscription N$171.00. Fee note on the poster: these fees are for individual clients except where labelled; business or corporate clients contact a branch.
- Business EasyWallet is part of the iBank platform. Send funds to a recipient's cellphone number. Maximum N$5,000 per day per recipient. Up to 50 recipients at once. Recipient details can be saved. The business transactional account must be linked to iBank. Recipients do not need a bank account. Product detail for BusinessWallet sits in Products (`ba_products.md` Corporate Banking).
- Corporate Internet Banking (CIB): the CIB crawl page for Internet Banking is only a list of related solutions. See GAP list.

#### Apply Online

- The Apply Online tool asks whether the application is Personal or Business, then the banking need: Transact, Save, Borrow, International Banking Services or Plan. The customer must agree to product terms and conditions and the Privacy Policy.
- The assistant explains this step. It does not submit applications. Account opening requirements are in Products.

### ATM Network Operations

Guide-only. The assistant does not execute ATM actions.

- The website finder shows nearest branch, nearest ATM, nearest Self-Service Banking Machine, or a search by branch or region name. The browser asks for location and uses it only to show the nearest site.
- Filters: Branches, ATMs, Self-Service Banking Machines. ATM types: all Note and Coin accepting (Depositor) and withdrawal ATMs; Coin accepting (Depositor) only; Note accepting (Depositor) and withdrawal ATMs; Withdrawals only.
- A downloadable "Cash Express ATMs" list is offered. GAP: the list content is not in the crawl.
- EasyWallet cardless cash withdrawal works at any Bank Windhoek ATM. The wallet is protected by a PIN set through Cellphone Banking. The steps on the ATM screen are not published. Never ask for the PIN in chat.
- Published ATM and related fee lines (current column, poster 25 June 2026, individual clients):

| Item | Fee |
|---|---|
| Cash deposit in branch and at ATM | Free |
| Cash withdrawal at own ATM | N$13.00 per N$300.00, minimum N$13.00, maximum N$63.95 |
| Cash withdrawal at other bank's ATM | N$7.20 plus N$13.70 per N$500.00, maximum N$35.00 |
| Cash withdrawal at international ATM | N$15.00 per N$300.00 plus N$46.00 |
| Balance enquiry at Bank Windhoek ATM | Free |
| Balance enquiry at other bank's ATM | N$1.60 |
| Mini-statement at Bank Windhoek ATM | N$6.10 |
| Declined transactions at ATM (on-us and off-us) | Free |
| EasyWallet ATM withdrawal | First withdrawal free, then N$11.00 per transaction |

Fee scope note: the poster applies these to Current, Transactional and Savings accounts. Some product packages differ. For account-specific ATM rules see `ba_products.md`.

### Branch Location Operations

- Branch hours (as published): Monday to Friday 08:30 to 15:30, Saturday 08:30 to 12:00. All branches are closed on Sundays and Public Holidays.
- Find a branch through the website finder or by calling 061 299 1200.
- Things that need a branch (from channel pages): update a cellphone number, relink a card, request a new card, authorise a customer on an account, link a third profile to a device, full Cellphone Banking registration with Namibian ID or Passport, sign up for e-statements, AlertMe sign-up (also by phone), EasyWallet transfer failures.
- Head Office: 119 Independence Avenue, Windhoek, Namibia. Postal address: PO Box 15, Windhoek, Namibia.
- GAP: no individual branch addresses, trading-hour exceptions or regional lists are in the crawl. The finder is dynamic.

### Cellphone Banking (USSD)

Part of Channel Specific (customer access by mobile network). Guide only for execution. Facts below merge the marketing page and the live CellPhone Banking FAQ (bankwindhoek.com.na, checked Nov 2026).

- Short code: `*140*295#`. MTC SIM and MTC coverage required. Profile limited to one cellphone number.
- Limited Access (self-register by dialing the short code): view balances; mini statement (last 3 transactions); purchase MTC prepaid airtime.
- Full Access (branch application with Namibian ID or passport): funds transfer to a cell number or Bank Windhoek account; prepaid MTC airtime; MTC postpaid / contract payments; electricity anytime; monthly utility payments to predefined third parties (for example Multichoice, Telecom, City of Windhoek); register beneficiaries at branch or use iBank beneficiaries.
- Airtime shortcodes published: BW client `*140*295*3*3*1#`; EasyWallet-only client same; buy from EasyWallet account `*140*295*4*4*1#`; contract numbers `*140*295*3*4#`.
- Bank fees: no registration cost and no monthly fee. Network provider deducts a standard network fee of N$1.00 from airtime for every 3-minute session.
- Forgotten PIN: Contact Centre 061 299 1200 or 083 299 1200 for PIN reset.
- Transfer limits (FAQ): beneficiary and third-party transfers N$2,000 daily, unlimited per month.
- MTC airtime top-up limits (FAQ): Limited Access N$50 daily / N$200 monthly; Full Access N$1,000 daily / N$1,000 monthly.
- Accounts: all personal savings and transactional accounts; unlimited beneficiaries (turn-page on screen).
- Poster fees (current column, individual clients):

| Item | Fee |
|---|---|
| Beneficiary and third-party payments | N$6.70 |
| Mobile to mobile payments | N$6.70 |
| Mobile to account payments | N$6.70 |
| Top-ups | N$1.75 |
| Balance enquiry | Free |
| Mini statement | Free |
| Prepaid electricity purchase | N$1.10 |
| EasyWallet send money | N$14.00 / N$28.00 / N$41.50 / N$41.50 by band |

- Closed GAP: Cellphone Banking FAQ now synthesised above. Full USSD menu tree beyond published shortcodes remains unpublished.

### EasyWallet (wallet channel facts)

Money and ledger rules sit in Operations (Payment Orchestration, `surface.easywallet_send`). Channel access and limits:

- Send up to N$5,000 per day to any MTC cellphone number from a Bank Windhoek account.
- Receive up to N$5,000 per day on an MTC number.
- Maximum wallet balance N$20,000.
- Cardless cash withdrawal at any Bank Windhoek ATM; buy airtime or electricity; protect the wallet with a PIN through Cellphone Banking (USSD).
- Wallet-to-wallet transfer to any MTC number through `*140*295#`: choose EasyWallet, then Send. No cash-out needed. The marketing page prints the code as "140295#". The `*140*295#` form is the one used for registration.
- Fees (poster current column): wallet-to-wallet N$6.00 (Wallet2Wallet FAQ N$4.00 lags — quote N$6.00); reversal N$33.75; prepaid electricity N$1.10; top-ups N$2.00; max wallet balance N$20,000. Wallet2Wallet daily limit N$2,000; KYC (ID or passport) required before send; receive allowed before KYC. **TN Mobile:** FAQ and launch still say MTC only; sending to a TN number returns an invalid-number error until the bank announces TN Mobile support (closed as not live).
- Eligibility: receive with any MTC number. Send with a Savings, Cheque or Transactional Account linked to Cellphone Banking or the Mobile App.
- Fraud note: fraudsters who obtain digital banking credentials can register customers for apps and EasyWallet and withdraw cash at ATMs. Recovery is rare when the customer shared the information. Banks are not held liable for losses from shared credentials. Quote the fraud page, never promise recovery.

### Card Terminal Operation and Financial Gateway (business merchant channels)

Audience: business. Handoff to the business banking desk. Product ownership: Products (`ba_products.md` Merchant Relations and Merchant Acquiring). Operations owns Card eCommerce Gateway settlement behaviour. Facts below come from the business digital services page.

- **Standard POS:** accepts all Visa and MasterCard debit and credit cards. Operates over WiFi or mobile data. Handheld devices with built-in modems. Settlement in the next business day from when the device has banked. Transaction records, regular fraud training, merchant staff training, 24/7 support via the nationwide branch network. Available to businesses with an account at Bank Windhoek.
- **Integrated POS:** merges with the store cash register for immediate clearance. Fewer errors, quicker processing, better reporting and reconciliation.
- **EasyPOS:** pocket-sized handheld, no cellphone needed, MTC SIM or WiFi, e-receipts by email. Rental N$150 per month (VAT excluded), 2.5% commission per transaction, minimum monthly commission N$250 (VAT excluded). Only for existing Bank Windhoek SME clients with a Business Current Account, annual turnover up to N$5 million, in Fast Moving Consumable Goods, Quick Service Restaurants or Transport.
- **E-Commerce (Financial Gateway):** 3D Secure transactions verified by Visa through partner Adumo Online. PCI DSS compliant. Integration options: Enterprise (API), Virtual (payment page hosted by Wire Card), Payment Link (email links). Fraud checks include BIN, Luhn, CVV, 3DS, AVS, velocity, IP and blacklist. Only for websites that meet card scheme requirements such as the Visa Internet Merchant requirements.
- Wire Card and Adumo Online are names as published. GAP: confirm current gateway partner with the business desk before quoting a vendor.

### Advanced Voice Service

- The only published voice channel is the Customer Contact Centre (see Servicing). No IVR menu, call recording or voice-biometric facts are published. Stub only.

## Servicing

### Contact Center Operations

- Customer Contact Centre: **061 299 1200** (international form +264-61-299 1200). Published as a 24 hour centre on the website notice and as 24/7 on the Transaction Account page.
- Secondary line: +264-83-299 1200.
- Internet Banking queries: +264-83-299 0350.
- Email: info@bankwindhoek.com.na.
- Address: Head Office, 119 Independence Avenue, Windhoek. Postal: PO Box 15, Windhoek, Namibia.
- Call the Contact Centre for: stolen or lost device de-link, duplicate registration, username already taken, OTP not received after 4 or more minutes, suspected fraud or unrecognised transactions (stop transactions at once; swift action may allow recovery), AlertMe sign-up, routing to business, CIB or wealth teams.
- Corporate and Institutional Banking service desk (CIB audience): +264 61 299 1491, cibservicedesk@bankwindhoek.com.na, 2nd floor, Capricorn House, 119 Independence Avenue, Windhoek. Route CIB customers here via the CIB relationship manager.
- The website contact form collects first name, last name, email, mobile number, topic (Inquiry, Site Administration, Other), message and token, and allows attachments. The personal Contact Me form collects name, surname, email, telephone, topic, preferred contact mode (Email or Telephone), preferred contact days and times (Morning, Lunchtime, Afternoon, After Hours), message and attachments. Topics: Cellphone Banking, Complement or Complaint, Corporate Banking, Currency Rates, Fees and Charges, HeyJude App, Internet Banking, Legal Access Cover, Life Cover Benefit, Listed Bonds, Market Indicators, Mobile App, NSFAF Cards, Other, Savings Rates, Switch, Travel Insurance, Treasury Advisory Service, Treasury Bills, Victim of Fraud, Visa or Credit Card, Website, Website Administration.
- The assistant never asks for a PIN, OTP, password or full card number in a contact form description or chat.

### AlertMe (SMS notification channel)

Surface: `surface.alertme_queue`. The assistant reads status or queue only. It does not opt customers in.

- Complimentary SMS notification service for every transaction from and to a Bank Windhoek Debit Card.
- Alerts for cash withdrawals, purchases, PIN transactions, fund transfers, balance enquiries and failed transactions. Early warning of unauthorised activity.
- Also notifies customers by SMS or email on Internet Banking logon.
- Eligibility: customers with a Bank Windhoek Debit or Credit Card. Prerequisite from Mobile App FAQ phone-number update path: visit nearest branch or call the 24/7 Customer Contact Centre 061 299 1200 so the number on the account is current (needed for SMS OTP and AlertMe).
- Updating the cellphone number at a branch enables AlertMe notifications.
- Account packages that include AlertMe at no charge: see `ba_products.md`.

### Interactive Help and Point of Service

- Mobile App FAQ is the in-app help source. All Q+A are folded into Channels above.
- Mobile App notifications and the FAQ link on the Mobile App page are the in-app help route. No live chat product is published. GAP.

### Service Directory

| Need | Owner |
|---|---|
| Personal channel support | Customer Contact Centre 061 299 1200 or branch |
| Branch and ATM locations | Website finder; Contact Centre |
| Business digital channels | Business banking desk or branch |
| CIB digital channels | CIB relationship manager; CIB service desk |
| Fraud and compromised device | Contact Centre immediately; branch for device de-link follow-up |
| Capricorn Asset Management or Private Wealth | CAM or Private Wealth desks as in `00_bian_routing_and_handoff.md` |

### Servicing Issue and Event History

- Not published as a customer-facing channel. Customers see payment status in beneficiary history and notices pending on the Manage Notices screen. Stub.

## Distribution

- No Bank Windhoek distribution channel page (agents, third-party distribution) is in the priority crawl. Branch and website are the published distribution routes. Product distribution rules sit in Products. Stub.

## Information Providers

- The Contact Me topic list names Currency Rates, Market Indicators and Savings Rates, which implies market information pages exist on the Bank Windhoek site. No such customer-facing page is in the Channels source set. Treasury pricing and rates belong to Products (CIB, treasury and deposits). Stub.
- GAP: confirm whether Market Indicators, Currency Rates and the HeyJude App have crawlable pages. The crawl holds no HeyJude App page.

## Example questions

| Question | Where to answer |
|---|---|
| How do I register on the Bank Windhoek app? | Mobile App registration and login; explain steps; never collect PIN or OTP in chat |
| I did not get my OTP | Registration errors table; Contact Centre after 4 minutes |
| My phone was stolen | Customer Access Entitlement; Contact Centre 061 299 1200 to de-link |
| How many devices can I use? | 5 devices; 2 profiles per device |
| Can I use the app for my business? | Sole Proprietors only; business desk for others |
| What can I do on Cellphone Banking? | Cellphone Banking section; `*140*295#` guide only |
| How much can I send with EasyWallet? | N$5,000 per day send and receive; N$20,000 maximum balance; fees by band |
| Branch opening hours? | Weekdays 08:30 to 15:30; Saturday 08:30 to 12:00; closed Sundays and public holidays |
| Where is the nearest ATM? | Finder on the website; guide only |
| Contact the bank | 061 299 1200 (24 hour) |

## GAP list (status after Nov 2026 web pass)

- Cellphone Banking FAQ: **closed**.
- E-Secure Token sync/lock/replace: **closed** from iBank T&Cs §1.6 + Manage Access page (above).
- Confirmation letter: **closed** for behaviour (App reduced fee, free resend while valid, validation site). Exact retail App NAD amount still not on the retail fees poster — quote reduced-vs-branch only unless Contact Centre confirms.
- TN Mobile Wallet2Wallet: **closed as not live** (MTC only; TN returns invalid).
- AlertMe / number update prerequisite: **closed** from Mobile App FAQ.
- Cash Express ATM list and individual branch/ATM addresses: dynamic finder only — hand off.
- App transaction limit amounts (beyond cellphone FAQ N$2,000 third-party): managed in-app; amounts not published — do not invent.
- Pay2Phone: poster N$8.50 only; no product explainer page.
- HeyJude App / Market Indicators / Currency Rates: no crawlable product pages found.
- CIB Internet Banking depth: hand off to CIB RM.
- Business Mobile App: still “available soon” on FAQ — no date.
