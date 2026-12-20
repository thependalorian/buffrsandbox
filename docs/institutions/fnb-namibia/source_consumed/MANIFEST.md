---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
---

# FNB Namibia source_consumed — inventory

## Authority order

1. `pricing/retail_pricing_guide_july_2025.md`
2. `pricing/business_pricing_guide_july_2025.md`
3. `pricing/lending_rates_2025-02-14.md` (prime / existing HL snapshot only)
4. `channels/ewallet.md` (cleaned how-to; fee bands defer to retail guide on conflict)
5. `channels/banking_app.md` / `channels/cellphone_banking.md`
6. `channels/cellphone_banking_faq_2013.md` — historic USSD how-to; stale risk
7. `products/digiplus.md` / `products/cardwise.md` / `products/contactless_cards_faq.md`
8. `triage_demote/` — raw chrome crawls (audit only)

## Reservoirs (not SoT)

- `fin-agent-kg/documents/fnb_namibia/`
- `LifeCompass/consolidated_banks/FNB_Namibia/`

## Quality note

Raw eWallet crawl mixed product copy with branch-locator dumps and hundreds of URLs. Cleaned extract keeps product/how-to only; raw archived under `triage_demote/`. Cellphone FAQ PDF is October 2013 — do not treat as 2025 fee truth.

## terms/ (added 2026-11-17)

Full-text extracts of the bank's own PDF documents (pdftotext, reading order) from the original binaries in the LifeCompass crawl: terms and conditions, how-to guides, pricing, KYC and product documents. Corporate reports, bond and investor documents and monthly fund fact sheets are not kept. Distillation used keyword extraction and reading around key clauses, never a full line by line read, except where the Status says read in full. 78 documents here: 31 distilled, 47 classified by type and not distilled, 0 not opened.

Not ingested, from the crawl (counts of unique PDFs):

- skipped corporate or report: 50
- skipped older fund or index issue: 573
- skipped too little text (scan or form): 24
- duplicate binary: 1
- corporate, bond, tender or governance documents removed after ingestion: 1
- removed as duplicates of text already consumed: 3

| File | Source PDF | Pages | Binary sha256-12 | Status |
|---|---|---|---|---|
| `terms/act15_1997.md` | act15_1997.pdf | 23 | `2bdb22fea093` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/bankinstitutionsact1998.md` | BankInstitutionsAct1998.pdf | 89 | `367b19d4a9e2` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/bopcodes.md` | BoPCodes.pdf | 33 | `8ea1b422fe3a` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
| `terms/business_credit_card_terms.md` | d002__Consumer_Credit_Card_Terms_and_Conditions.pdf | 7 | `ed68a635d68d` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/cashflow_relief_general_terms_and_conditions.md` | Cashflow_Relief_General_Terms_and_Conditions.pdf | 3 | `2b88531f2300` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/cellphone_termsconditions_01.md` | Cellphone_TermsConditions_01.pdf | 4 | `7bdd77c6b62a` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/cellphonebanking.md` | CellphoneBanking.pdf | 15 | `5bfc669f6e99` | Multilingual cellphone banking guide: limits taken from the FAQ, not distilled separately |
| `terms/cellphonebankingnamibia_faq_s.md` | CellphoneBankingNamibia-FAQ_s.pdf | 10 | `5fb9d2b51f26` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/consumer_credit_card_terms.md` | ConsumerCreditCardTermsandConditions.pdf | 12 | `a10e3c39370b` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/debitsalarybeneficiaryswitchingbooklet.md` | DebitSalaryBeneficiaryswitchingbooklet.pdf | 8 | `070fcf016813` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/debitsalaryswitchforms.md` | DebitSalaryswitchforms.pdf | 4 | `7b4701871368` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/ecommerce_facility_terms_and_conditions.md` | eCommerce_Facility_Terms_and_Conditions.pdf | 3 | `11a72fc829ef` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/esp_gold_smartphone_campaign_terms_and_conditions.md` | ESP_Gold_Smartphone_campaign_Terms_and_Conditions.pdf | 3 | `8302983a4912` | Time-limited campaign terms: not distilled (classified by title and opening text; not read) |
| `terms/espgoldincentivecampaigngenerictscs.md` | ESPGoldIncentiveCampaignGenericTsCs.pdf | 3 | `ec0d5e2100b4` | Time-limited campaign terms: not distilled (classified by title and opening text; not read) |
| `terms/firstrandcookienoticemay2020.md` | FirstRandCookieNoticeMay2020.pdf | 6 | `1fe6eca2d98b` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/firstrandnamibiagroupcustomerprivacynotice.md` | FirstRandNamibiaGroupCustomerPrivacyNotice.pdf | 23 | `481cc69b4552` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/firstrandnamibiagroupsupplierprivacynotice.md` | FirstRandNamibiagroupsupplierprivacynotice.pdf | 12 | `27c68bed9d99` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/fnb_business_pricing_guide_july_2025.md` | FNB_Business_Pricing_Guide_July_2025.pdf | 28 | `9e43bfa2de59` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/fnb_homeowners_book.md` | FNB_HomeOwners_Book.pdf | 15 | `eefb44f56d47` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnb_howtoguide_3retailglobalreceipts.md` | FNB_HowToGuide_3RetailGlobalReceipts.pdf | 6 | `b3e6ee6384ff` | Step-by-step screen guide: not distilled (classified by title and opening text) |
| `terms/fnb_howtoguide_globalpaymentsonapp.md` | FNB_HowToGuide_GlobalPaymentsonApp.pdf | 8 | `3d9aeffdd885` | Step-by-step screen guide: not distilled (classified by title and opening text) |
| `terms/fnb_howtoguide_globalpaymentsonlinebanking.md` | FNB_HowToGuide_GlobalPaymentsOnlineBanking.pdf | 18 | `d8c9cb0c8e54` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnb_howtoguide_globalpaymentswithonlinebankingenterprise.md` | FNB_HowToGuide_GlobalPaymentswithOnlineBankingEnterprise.pdf | 20 | `aff7dc3d6300` | Step-by-step screen guide: not distilled (classified by title and opening text) |
| `terms/fnb_lifeinsured_requestform.md` | FNB_LifeInsured_RequestForm.pdf | 2 | `a42a33c6d9af` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/fnb_loan_credit_life_insurance_terms_and_conditionsfnb_loan_credit_life_insuranc.md` | FNB_Loan_Credit_Life_Insurance_Terms_and_ConditionsFNB_Loan_Credit_Life_Insurance.pdf | 1 | `23c606e01daf` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnb_namibia_privateclients_brochure.md` | FNB_Namibia_PrivateClients_Brochure.pdf | 12 | `3f114d7362b6` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnb_pricing.md` | FNB_pricing.pdf | 24 | `9e9a0349718b` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/fnb_pricing_2018_2019.md` | FNB_pricing_2018-2019.pdf | 18 | `a77b57f4693e` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/fnb_pricing_retail_guide_july_2025.md` | FNB_Pricing_Retail_Guide_July_2025.pdf | 23 | `bfc3b4c35b95` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/fnb_slow_lounge.md` | FNB_Slow-lounge.pdf | 6 | `f682a08358fa` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/fnb_unit_trusts_minimum_investment_limit_notice.md` | FNB_Unit_Trusts_Minimum_Investment_Limit_Notice.pdf | 2 | `6c0b734b4d8e` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnbci_pricing_guide.md` | FNBCI_Pricing_Guide.pdf | 6 | `ca0c0faaf8f3` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/fnbciaccountv6.md` | FNBCIaccountV6.pdf | 2 | `36a277fcedbe` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/fnbcommercialcashbackrewards.md` | FNBCommercialCashbackRewards.pdf | 6 | `80d094b17c5b` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnbnambia_general_termsandconditionsfinal.md` | FNBNambia_General_TermsandConditionsFINAL.pdf | 7 | `d00a6fae1006` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnbpricingbusinessguide2023_2024.md` | FNBPricingBusinessGuide2023-2024.pdf | 28 | `8cc451c9f8a3` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/fnbrewards_web_gold_goals_v2.md` | FNBRewards_web_Gold_goals_v2.pdf | 1 | `5c17aa74a40f` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/fnbrewards_web_pc_goals_v3.md` | FNBRewards_web_PC_goals_v3.pdf | 1 | `15b2fe4946cd` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/fnbrewards_web_platinum_goals_v2.md` | FNBRewards_web_Platinum_goals_v2.pdf | 1 | `32968e5e8024` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/fnbrewards_web_pw_goals_v3.md` | FNBRewards_web_PW_goals_v3.pdf | 1 | `4c50adc48093` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/fnbrewardsfaqs.md` | FNBRewardsFAQs.pdf | 2 | `ecbf5a36d97b` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnbrewardspwrewardstable.md` | FNBRewardsPWRewardsTable.pdf | 1 | `50ffa1506727` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/fnbrewardstscs.md` | FNBRewardsTsCs.pdf | 5 | `cf9415832dc7` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/fnbsendmoneytermsconditions.md` | FNBSendMoneyTermsConditions.pdf | 5 | `2587dcdf888c` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/foreign_exchange_transactions_terms.md` | d002__Foreign_Exchange_Transactions_Terms_And_Conditions.pdf | 23 | `7f1e6ea8b452` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/foreigncurrencyformentities.md` | ForeignCurrencyFormEntities.pdf | 4 | `9f9a5ca7ce98` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/foreigncurrencyformindividuals.md` | ForeignCurrencyFormIndividuals.pdf | 3 | `8490422bfe61` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/fraud_brochure.md` | Fraud_Brochure.pdf | 9 | `3200e8f2c0ae` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/general_terms_and_conditions.md` | General_Terms_and_Conditions.pdf | 38 | `aca37dc78582` | Distilled by keyword extract into ba_products.md (terms section); this is the merchant acquiring general terms |
| `terms/itasuserguidenamibia.md` | ITASUserGuideNamibia.pdf | 7 | `bd84881357c6` | Read in full; recorded against gap G-045 and the NamRA note in the institutions README |
| `terms/kyc_associations_and_entities.md` | KYC-Associations-and-Entities.pdf | 1 | `33e30dae64d9` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_closed_corporations.md` | KYC-Closed-Corporations.pdf | 1 | `376fe9074dec` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_foreign_private_company.md` | KYC-Foreign-Private-Company.pdf | 2 | `8bd1658873bc` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_partnerships.md` | KYC-Partnerships.pdf | 1 | `31895d610c57` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_private_company.md` | KYC-Private-Company.pdf | 2 | `d3ad65c8dd99` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_public_company.md` | KYC-Public-Company.pdf | 1 | `24d5ea2ec23b` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_sole_proprietors.md` | KYC-sole-proprietors.pdf | 1 | `0bccaec5f0b1` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/kyc_trusts.md` | KYC-Trusts.pdf | 1 | `c15f3f3e8d85` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/list_of_approved_installers_suppliers.md` | List_Of_Approved_Installers_Suppliers.pdf | 6 | `40925a98bce7` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
| `terms/maximiserblackfridaycampaign_generictermsandconditionsconditions.md` | MaximiserBlackFridaycampaign_GenericTermsandConditionsConditions.pdf | 3 | `4cbc3c052d04` | Time-limited campaign terms: not distilled (classified by title and opening text; not read) |
| `terms/namibiaappguide.md` | NamibiaAppGuide.pdf | 24 | `7555bce6afb2` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/namibiafaqscontactlesscards.md` | NamibiaFAQsContactlessCards.pdf | 3 | `a3447ebf02c9` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/obeglobalreceipts.md` | OBEGlobalReceipts.pdf | 12 | `27e9b3791d0f` | Step-by-step screen guide: not distilled (classified by title and opening text) |
| `terms/online_termsconditions_01.md` | Online_TermsConditions_01.pdf | 5 | `68dae974318f` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/onlinesecure_faq_fnb.md` | OnlineSecure-faq-fnb.pdf | 2 | `2e1296c16ea5` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/pan_african_cash_to_card_migration_generic_ts_and_cs.md` | Pan-African-Cash-to-card-migration_Generic-Ts-and-Cs.pdf | 3 | `81b3d05753d9` | Time-limited campaign terms: not distilled (classified by title and opening text) |
| `terms/personalloansagreementtermsandconditions.md` | PersonalLoansAgreementTermsandConditions.pdf | 3 | `73d011b68d47` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/platform_rules.md` | Platform_Rules.pdf | 6 | `d4d63b8c238e` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/rewardsbrochure.md` | Rewardsbrochure.pdf | 7 | `0d06f757769e` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/savings_pocket_rules_tcs.md` | Savings_Pocket_Rules-TCs.pdf | 1 | `b3cbda8a919c` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/sendmoneyfaq.md` | SendMoneyFAQ.pdf | 2 | `eef63845e554` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/senior_cover_70_75_yrs.md` | Senior_Cover_70-75_yrs.pdf | 12 | `442d74491c66` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/sme_cashflow_relief_terms_and_conditions.md` | SME_Cashflow_relief_Terms_and_Conditions.pdf | 4 | `5e967a66f59c` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/speedpoint_device_terms_and_conditions.md` | Speedpoint_Device_Terms_and_Conditions.pdf | 7 | `6ce2036b0fdd` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/swipelikeabosstermsandconditions.md` | swipeLikeABossTermsAndConditions.pdf | 5 | `2848000201b1` | Time-limited campaign terms: not distilled (classified by title and opening text; not read) |
| `terms/tciboutwardtc.md` | TCIBOutwardTC.pdf | 10 | `46155a700a73` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/the32daystepupinterestcampaigntermsandconditions.md` | The32DayStepUpInterestCampaignTermsandConditions.pdf | 3 | `16a2b18d33cb` | Time-limited campaign terms: not distilled (classified by title and opening text; not read) |
| `terms/transactional_business_accounts_terms.md` | d002__FNBNamibiaTransactionalCommercialandBusinessBankAccountsTermsandConditions.pdf | 7 | `ee15cdb8f99d` | Distilled by keyword extract into ba_products.md (terms section) |


## Added 2026-11-17 (channels)

| File | Content | Status |
|---|---|---|
| `channels/ewallet_bulk_payments.md` | Business eWallet Bulk Payments page, cleaned; adds a third fee figure (N$9.00) and an internal limit conflict (N$5,000 text against N$2,000 table) | Distilled into ba_operations.md as a conflict |
