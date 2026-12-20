---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
---

# Nedbank Namibia source_consumed — inventory

## Authority order

1. `pricing/banking_fees_2025.md` and `pricing/basic_banking_fees_2025.md` (3 Mar 2025–1 Mar 2026)
2. `pricing/transactional_product_guide_2025_fees.md` (package monthlies / benefits)
3. `products/silver_account.md` / `gold_account.md` / `platinum_account.md`
4. `channels/mobimoney_*.md` / `channels/mobile_banking.md`
5. `reject/sa_savvy_bleed.md` — rejection notes only (never as Namibia product truth)
6. `triage_demote/*_loading_only.md` — empty JS shells; re-crawl before citing

## Do not duplicate

Keep one Banking Fees extract and one Transactional Product Guide extract. SA Savvy lives only under `reject/`.

## Reservoir note

Repo-root `nedbank_namibia_complete_crawl/` ≈ LifeCompass consolidated NED crawl (see CORPUS_SOURCE_OF_TRUTH D06). Prefer consolidated when mining.

## terms/ (added 2026-11-17)

Full-text extracts of the bank's own PDF documents (pdftotext, reading order) from the original binaries in the LifeCompass crawl: terms and conditions, how-to guides, pricing, KYC and product documents. Corporate reports, bond and investor documents and monthly fund fact sheets are not kept. Distillation used keyword extraction and reading around key clauses, never a full line by line read, except where the Status says read in full. 44 documents here: 16 distilled, 28 classified by type and not distilled, 0 not opened.

Not ingested, from the crawl (counts of unique PDFs):

- skipped corporate or report: 19
- skipped too little text (scan or form): 10
- corporate, bond, tender or governance documents removed after ingestion: 7
- removed as duplicates of text already consumed: 3

| File | Source PDF | Pages | Binary sha256-12 | Status |
|---|---|---|---|---|
| `terms/016920nb_transactional20product20guide_2019_final20sml20002.md` | 016920NB-Transactional20Product20guide-2019-FINAL20sml20002.pdf | 14 | `04267b7dffd7` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/acknowledgement_indemnity_declaration_online_mobile_app_cross_border_payment_req.md` | acknowledgement-indemnity-declaration-online-mobile-app-cross-border-payment-request.pdf | 1 | `c40f3d278fdd` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/banking_fees_2025.md` | Banking-Fees-2025.pdf | 1 | `8a64f7b0f961` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/basic_banking_fees_2025.md` | Basic-Banking-Fees-2025.pdf | 1 | `8ebed015500c` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/bop_category_guidelines.md` | BoP-Category-Guidelines.pdf | 21 | `5f0dc0e1e789` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
| `terms/cards_terms.md` | d002__Terms-and-Conditions-Cards.pdf | 9 | `8cf70d4dfee0` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/code_of_banking_practice.md` | d002__code-of-banking-practice-namibia.pdf | 28 | `56299fd15c6b` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/cookie_policy.md` | Cookie-policy.pdf | 2 | `a7bd168a75ef` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/disclaimer_namibia.md` | Disclaimer-Namibia.pdf | 2 | `7de7816b1bbe` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/fca_agreement_for_investment.md` | fca-agreement-for-investment.pdf | 5 | `be3c24109c3a` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/foreign_currency_account_brochure.md` | foreign-currency-account-brochure.pdf | 4 | `bc45c9f0c809` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/general_terms.md` | d002__Terms-and-Conditions-General.pdf | 9 | `7419d3edba2f` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/glossary20of20terms20for20entity20self_certification_approved.md` | Glossary20of20terms20for20entity20self-certification_Approved.pdf | 10 | `f41635e3dc55` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
| `terms/glossary_of_terms_for_individual_and_contolling_persons_self_certification_appro.md` | Glossary_of_terms_for_individual_and_contolling_persons_self-certification_Approved.pdf | 5 | `e3ab86fe17e5` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
| `terms/indemnity_telephone_fax_email_sms.md` | indemnity-telephone-fax-email-sms.pdf | 2 | `d7c3c5db053d` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/installment_sale_terms_and_conditions.md` | installment-sale-terms-and-conditions.pdf | 2 | `8a73954ca316` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/inward_international_payment_form.md` | Inward-International-Payment-form.pdf | 1 | `41944c64d8c9` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/mobimoney_client_guide.md` | MobiMoney-Client-guide.pdf | 16 | `4b722d6152e8` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/namibia_mobimoney_terms_and_conditions.md` | Namibia-MobiMoney-Terms-and-Conditions.pdf | 4 | `f11eebf1e4f4` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/namibiaretailprofileclientapplicationforms003.md` | NamibiaRetailProfileClientApplicationForms003.pdf | 7 | `5abb85bf4eac` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/namibiatermsandcondition1.md` | NamibiaTermsandCondition1.pdf | 10 | `83c632928794` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/namibiatransactionalproducts.md` | NamibiaTransactionalProducts.pdf | 1 | `93a046b0cbb0` | Newsletter or marketing content: not distilled (classified by title and opening text; not read) |
| `terms/nampay_faq_brochure.md` | NamPay-FAQ-brochure.pdf | 8 | `27da25686e14` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/nar_fatca_crs_frequently_asked_questions.md` | NAR-FATCA-CRS-Frequently-Asked-Questions.pdf | 45 | `2c041a0c1a4e` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
| `terms/nb_tap_go_faq_card.md` | NB-Tap-Go-FAQ-card.pdf | 2 | `b91c4a51484d` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/nedbank_individual_funeral_plan_application_form_2019.md` | Nedbank-Individual-Funeral-Plan-Application-form-2019.pdf | 3 | `f6c73ae12e74` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/nnla_credit_life_death_claim_form.md` | NNLA-Credit_Life-Death-claim-form.pdf | 5 | `8c6910ea3027` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/nnla_credit_life_disability_claim_form.md` | NNLA-Credit_Life-Disability-claim-form.pdf | 6 | `285c1c014988` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/nnla_credit_life_personal_catastrophe_claim_form.md` | NNLA-Credit_Life-Personal-Catastrophe-claim-form.pdf | 4 | `6a838643ef54` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/nnla_credit_life_retrenchment_claim_form.md` | NNLA-Credit_Life-Retrenchment-claim-form.pdf | 2 | `3fe170844cff` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/nnla_funeral_plan_claim_form.md` | NNLA-Funeral_Plan-Claim-form.pdf | 4 | `d1427b172e42` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/npw_international_cvp.md` | NPW-International-CVP.pdf | 1 | `8596fb68ef55` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/outward_international_payment_request_form.md` | Outward-International-Payment-Request-form.pdf | 2 | `e838511d9791` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/personal_home_loan_application_form.md` | personal-home-loan-application-form.pdf | 8 | `038ecd2a90a1` | Blank form or application: no rules to distil (classified by title and opening text; not read) |
| `terms/pricing2024_2025_digital_1.md` | Pricing2024_2025_digital_1.pdf | 1 | `06a3b599079e` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/pricing2024_2025_digital_2.md` | Pricing2024_2025_digital_2.pdf | 1 | `797452680a69` | Duplicate of a guide already consumed under pricing, channels or products (classified by title and opening text; not read) |
| `terms/privacy_notice_2019v2.md` | Privacy_Notice_2019v2.pdf | 11 | `9280c2ddf6ce` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/privacy_notice_namibia.md` | PRIVACY_NOTICE_NAMIBIA.pdf | 1 | `1f5f18b3cb0c` | Privacy, cookie or legal notice: no product rules (classified by title and opening text; not read) |
| `terms/standardguide_namibiadocument.md` | StandardGuide_Namibiadocument.pdf | 19 | `29fa69f0c4a7` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/stockbroking.md` | Stockbroking.pdf | 4 | `d89217396945` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/terms_and_conditions_on_line_banking.md` | Terms-and-Conditions-On-line-Banking.pdf | 9 | `c50d7a61f28d` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/transactional_product_guide_2025.md` | transactional-product-guide-2025.pdf | 32 | `3594cd136d57` | Distilled by keyword extract into ba_products.md (terms section) |
| `terms/transactional_product_guide_final_2024.md` | transactional-product-guide-final-2024.pdf | 28 | `ea4cd3346aa3` | Older edition superseded by a current guide (classified by title and opening text; not read) |
| `terms/tvs_awareness_broucher.md` | TVS-Awareness-broucher.pdf | 4 | `8296ae03eb20` | Reference list or glossary: not distilled (classified by title and opening text; not read) |
