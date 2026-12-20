---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
---

# Standard Bank Namibia source_consumed — inventory

## Authority order

1. Bank Charges Poster 2025 + product pricing brochures 2025 under `pricing/`
2. PayPulse cleaned channel extracts under `channels/`
3. `channels/withdraw_cash_at_till_faq_2025.md` — debit-card till cash how-to; fee amount Documented-gap
4. `channels/online_statement_confirmation_letter_faq_2025-08.md` — IB statement / confirmation letter (19 Aug 2025 FAQ)
5. Branches / service centres list

## File map

| Path | Role |
|---|---|
| `pricing/*_2025.md` | Product and poster fee authority |
| `channels/paypulse_*.md` | Digital / WhatsApp analogue how-to |
| `channels/withdraw_cash_at_till_faq_2025.md` | Cash at till campaign FAQ |
| `channels/online_statement_confirmation_letter_faq_2025-08.md` | E-stamped statement / confirmation |
| `channels/branches_and_service_centres_2024.md` | Network list (year in filename) |

No raw URL metadata in cleaned channel extracts. Prefer 2025 brochure figures over older marketing copy.

## terms/ (added 2026-11-17)

Full-text extracts of the bank's own PDF documents (pdftotext, reading order) from the original binaries in the LifeCompass crawl: terms and conditions, how-to guides, pricing, KYC and product documents. Corporate reports, bond and investor documents and monthly fund fact sheets are not kept. Distillation used keyword extraction and reading around key clauses, never a full line by line read, except where the Status says read in full. 29 documents here: 6 distilled, 23 classified by type and not distilled, 0 not opened.

Not ingested, from the crawl (counts of unique PDFs):

- skipped corporate or report: 28
- skipped too little text (scan or form): 6
- corporate, bond, tender or governance documents removed after ingestion: 9
- removed as duplicates of text already consumed: 4

| File | Source PDF | Pages | Binary sha256-12 | Status |
|---|---|---|---|---|
| `terms/10729_sbn_202520pricing20brochures_prestige20banking_web.md` | 10729_SBN_202520Pricing20Brochures_Prestige20Banking_WEB.pdf | 2 | `65fffb099d48` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12056_sbn_202520pricing20brochures_basic20blue20account_web.md` | 12056_SBN_202520Pricing20Brochures_Basic20Blue20Account_WEB.pdf | 2 | `447fb8d3e771` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_achiever20banking_web.md` | 12506_SBN_202520Pricing20Brochures_Achiever20Banking_WEB.pdf | 2 | `ca9c9058d1f1` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_business20banking_web.md` | 12506_SBN_202520Pricing20Brochures_Business20Banking_WEB.pdf | 2 | `ee6a47dfd7c1` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_classic20account_web.md` | 12506_SBN_202520Pricing20Brochures_Classic20Account_WEB.pdf | 2 | `bb29b6260b24` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_credit20card_web.md` | 12506_SBN_202520Pricing20Brochures_Credit20Card_WEB.pdf | 2 | `7f3058705bbd` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_current20account_web.md` | 12506_SBN_202520Pricing20Brochures_Current20Account_WEB.pdf | 2 | `eb614b763780` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_digi20youth20account20banking_web.md` | 12506_SBN_202520Pricing20Brochures_Digi20Youth20Account20Banking_WEB.pdf | 2 | `c3fae354a517` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_pioneer20account_web.md` | 12506_SBN_202520Pricing20Brochures_Pioneer20Account_WEB.pdf | 2 | `34dcd6e74947` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_private20banking20account_web.md` | 12506_SBN_202520Pricing20Brochures_Private20Banking20Account_WEB.pdf | 2 | `cb2f5022bc4f` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_savings20account_web.md` | 12506_SBN_202520Pricing20Brochures_Savings20Account_WEB.pdf | 2 | `f257ffca2178` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/12506_sbn_202520pricing20brochures_senior20transact_web.md` | 12506_SBN_202520Pricing20Brochures_Senior20Transact_WEB.pdf | 1 | `5d5ab203bb68` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/13207_sbn_2025cardusagecampaign_termsandconditions.md` | 13207_SBN_2025CardUsageCampaign_TermsandConditions.pdf | 1 | `92d0fe95cd69` | Time-limited campaign terms: not distilled (classified by title and opening text; not read) |
| `terms/2024_branches_and_service_centres.md` | 2024_Branches_and_Service_Centres.pdf | 5 | `f885028f5c08` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/202520pricing_bank20charges20poster.md` | 202520Pricing_Bank20Charges20Poster.pdf | 1 | `a07bdc68bb7d` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/2025faqwithdrawcashattillcampaign.md` | 2025FAQWithdrawCashAtTillCampaign.pdf | 3 | `224b819e9127` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/2025sbn_creditcarde_brochure.md` | 2025SBN_CreditCarde-Brochure.pdf | 11 | `5cf329b80e42` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/cibpolicyclientcommunication.md` | CIBPolicyClientCommunication.pdf | 1 | `3a1a76d4aa56` | Governance policy: not distilled (classified by title and opening text; not read) |
| `terms/digital_personal_loan_terms_2025.md` | d002__DigitalPersonalLoanTermsandConditions.pdf | 4 | `f8d4b03240ea` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/disclaimer2024.md` | DISCLAIMER2024.pdf | 2 | `c94a9865902c` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/internet_banking_terms.md` | d002__StandardBankNamibiaInternetBankingTCs.pdf | 10 | `671de4ef6ea6` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/mastercard_loungeaccess_registrationprocess_pdf003.md` | MasterCard_LoungeAccess_RegistrationProcess_PDF003.pdf | 1 | `a113a3aadc80` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/paypulsemobileapplicationtermsandconditions2024.md` | PAYPULSEMOBILEAPPLICATIONTERMSANDCONDITIONS2024.pdf | 27 | `3540ce48c025` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/paypulseprivacypolicy2024.md` | PAYPULSEPRIVACYPOLICY2024.pdf | 3 | `68250a13cd09` | Privacy, cookie or legal notice: no product rules (classified by title; keyword extract showed no product rules) |
| `terms/paypulsetermsandconditionsfuneralplan.md` | PAYPULSETERMSANDCONDITIONSFUNERALPLAN.pdf | 23 | `fd8507c0864b` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/personal_loan_terms_2025.md` | d002__PersonalLoan-TermsandConditions.pdf | 5 | `cef552cfb072` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/prestigeachiever.md` | PrestigeAchiever.pdf | 1 | `d50452aa5724` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/sbn_onlinestatementandconfirmationletterannouncementfaqpdf1_external19082025.md` | SBN_OnlineStatementandConfirmationLetterAnnouncementFAQPDF1-External19082025.pdf | 1 | `c425b0b01764` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/standardbanknamibiainternetbankingtcs.md` | StandardBankNamibiaInternetBankingTCs.pdf | 10 | `671de4ef6ea6` | Duplicate of internet_banking_terms.md (same text, compared on the first 300 lines) |
