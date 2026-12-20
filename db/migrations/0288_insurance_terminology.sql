-- Insurance, impairment and claims terminology (G-103 to G-110).
-- Synthetic simulation only. No live insurer, scheme, registry or supervisor connection.
-- Owned by the health-data-service / insurance-claims-service terminology surface.
-- Rollback: delete type_definition rows whose domain starts with insurance_/impairment_/adl_/severe_illness_/asisa_/group_assurance_/business_product_.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    -- insurance product line
    (md5('0288:insurance_product_line:OMP')::uuid, 'insurance_product_line', 'OMP', 'Old Mutual Protect (OMP)', 1, true, '{"source":"INSURANCE_PRODUCTS.md (crawled Old Mutual Namibia reference)"}'::jsonb),
    (md5('0288:insurance_product_line:KPF')::uuid, 'insurance_product_line', 'KPF', 'Key Person and Family (KPF)', 2, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_line:GREENLIGHT')::uuid, 'insurance_product_line', 'GREENLIGHT', 'GREENLIGHT', 3, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    -- insurance product type
    (md5('0288:insurance_product_type:LIFE_COVER')::uuid, 'insurance_product_type', 'LIFE_COVER', 'Life cover', 1, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:SEVERE_ILLNESS_COVER')::uuid, 'insurance_product_type', 'SEVERE_ILLNESS_COVER', 'Severe illness cover', 2, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:DISABILITY_INCOME_COVER')::uuid, 'insurance_product_type', 'DISABILITY_INCOME_COVER', 'Disability income cover', 3, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:FUNCTIONAL_IMPAIRMENT_COVER')::uuid, 'insurance_product_type', 'FUNCTIONAL_IMPAIRMENT_COVER', 'Functional impairment cover', 4, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:FUTURE_LIFE_COVER')::uuid, 'insurance_product_type', 'FUTURE_LIFE_COVER', 'Future life cover', 5, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:EXTENDED_FAMILY_FUNERAL_COVER')::uuid, 'insurance_product_type', 'EXTENDED_FAMILY_FUNERAL_COVER', 'Extended family funeral cover', 6, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:FAMILY_FUNERAL_COVER')::uuid, 'insurance_product_type', 'FAMILY_FUNERAL_COVER', 'Family funeral cover', 7, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:RETRENCHMENT_COVER')::uuid, 'insurance_product_type', 'RETRENCHMENT_COVER', 'Retrenchment cover', 8, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:ACCIDENTAL_DISABILITY_DEATH_COVER')::uuid, 'insurance_product_type', 'ACCIDENTAL_DISABILITY_DEATH_COVER', 'Accidental disability and death cover', 9, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:LAST_SURVIVOR_COVER')::uuid, 'insurance_product_type', 'LAST_SURVIVOR_COVER', 'Last survivor cover', 10, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:PREMIUM_PROTECTION')::uuid, 'insurance_product_type', 'PREMIUM_PROTECTION', 'Premium protection', 11, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_product_type:CHILD_IMPAIRMENT_BENEFIT')::uuid, 'insurance_product_type', 'CHILD_IMPAIRMENT_BENEFIT', 'Child impairment benefit', 12, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    -- insurance claim type
    (md5('0288:insurance_claim_type:DEATH')::uuid, 'insurance_claim_type', 'DEATH', 'Death claim', 1, true, '{"source":"DEATH_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:DISABILITY')::uuid, 'insurance_claim_type', 'DISABILITY', 'Disability claim', 2, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:SEVERE_ILLNESS')::uuid, 'insurance_claim_type', 'SEVERE_ILLNESS', 'Severe illness claim', 3, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:insurance_claim_type:FUNCTIONAL_IMPAIRMENT')::uuid, 'insurance_claim_type', 'FUNCTIONAL_IMPAIRMENT', 'Functional impairment claim', 4, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:RETRENCHMENT')::uuid, 'insurance_claim_type', 'RETRENCHMENT', 'Retrenchment claim', 5, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:FUNERAL')::uuid, 'insurance_claim_type', 'FUNERAL', 'Funeral claim', 6, true, '{"source":"DEATH_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:MOTOR')::uuid, 'insurance_claim_type', 'MOTOR', 'Motor claim', 7, true, '{"source":"GENERAL_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:PROPERTY')::uuid, 'insurance_claim_type', 'PROPERTY', 'Property claim', 8, true, '{"source":"GENERAL_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:GLASS')::uuid, 'insurance_claim_type', 'GLASS', 'Glass claim', 9, true, '{"source":"GENERAL_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:INJURY_ILLNESS')::uuid, 'insurance_claim_type', 'INJURY_ILLNESS', 'Injury or illness claim', 10, true, '{"source":"GENERAL_CLAIMS.md"}'::jsonb),
    (md5('0288:insurance_claim_type:MATERNITY')::uuid, 'insurance_claim_type', 'MATERNITY', 'Maternity benefit claim', 11, true, '{"source":"GENERAL_CLAIMS.md"}'::jsonb),
    -- insurance claim status
    (md5('0288:insurance_claim_status:SUBMITTED')::uuid, 'insurance_claim_status', 'SUBMITTED', 'Submitted', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0288:insurance_claim_status:UNDER_REVIEW')::uuid, 'insurance_claim_status', 'UNDER_REVIEW', 'Under review', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0288:insurance_claim_status:APPROVED')::uuid, 'insurance_claim_status', 'APPROVED', 'Approved', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0288:insurance_claim_status:REJECTED')::uuid, 'insurance_claim_status', 'REJECTED', 'Rejected', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0288:insurance_claim_status:PAID')::uuid, 'insurance_claim_status', 'PAID', 'Paid', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0288:insurance_claim_status:APPEALED')::uuid, 'insurance_claim_status', 'APPEALED', 'Appealed', 6, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0288:insurance_claim_status:WITHDRAWN')::uuid, 'insurance_claim_status', 'WITHDRAWN', 'Withdrawn', 7, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    -- impairment type
    (md5('0288:impairment_type:OCCUPATIONAL_DISABILITY')::uuid, 'impairment_type', 'OCCUPATIONAL_DISABILITY', 'Occupational disability', 1, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:impairment_type:FUNCTIONAL_IMPAIRMENT')::uuid, 'impairment_type', 'FUNCTIONAL_IMPAIRMENT', 'Functional impairment', 2, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:impairment_type:FRACTURE')::uuid, 'impairment_type', 'FRACTURE', 'Fracture', 3, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:impairment_type:SEVERE_ILLNESS')::uuid, 'impairment_type', 'SEVERE_ILLNESS', 'Severe illness', 4, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:impairment_type:ACCIDENTAL')::uuid, 'impairment_type', 'ACCIDENTAL', 'Accidental', 5, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    -- ADL scale
    (md5('0288:adl_scale:FUNCTIONAL_IMPAIRMENT')::uuid, 'adl_scale', 'FUNCTIONAL_IMPAIRMENT', 'Functional impairment scale', 1, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:adl_scale:ADL')::uuid, 'adl_scale', 'ADL', 'Activities of daily living', 2, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    -- severe illness category
    (md5('0288:severe_illness_category:CANCER')::uuid, 'severe_illness_category', 'CANCER', 'Cancer', 1, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:severe_illness_category:CARDIOVASCULAR')::uuid, 'severe_illness_category', 'CARDIOVASCULAR', 'Cardiovascular', 2, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:severe_illness_category:NEUROLOGICAL')::uuid, 'severe_illness_category', 'NEUROLOGICAL', 'Neurological', 3, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:severe_illness_category:ORGAN_FAILURE')::uuid, 'severe_illness_category', 'ORGAN_FAILURE', 'Organ failure', 4, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:severe_illness_category:TRANSPLANT')::uuid, 'severe_illness_category', 'TRANSPLANT', 'Major organ transplant', 5, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:severe_illness_category:PARALYSIS')::uuid, 'severe_illness_category', 'PARALYSIS', 'Paralysis', 6, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:severe_illness_category:DEGENERATIVE')::uuid, 'severe_illness_category', 'DEGENERATIVE', 'Degenerative disease', 7, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    -- benefit option
    (md5('0288:benefit_option:LUMP_SUM')::uuid, 'benefit_option', 'LUMP_SUM', 'Lump sum', 1, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:benefit_option:MONTHLY_INCOME')::uuid, 'benefit_option', 'MONTHLY_INCOME', 'Monthly income', 2, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:benefit_option:FUNERAL_BENEFIT')::uuid, 'benefit_option', 'FUNERAL_BENEFIT', 'Funeral benefit', 3, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:benefit_option:INCOME_REPLACEMENT')::uuid, 'benefit_option', 'INCOME_REPLACEMENT', 'Income replacement', 4, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    -- claim rejection reason
    (md5('0288:claim_rejection_reason:INSUFFICIENT_DOCUMENTATION')::uuid, 'claim_rejection_reason', 'INSUFFICIENT_DOCUMENTATION', 'Insufficient documentation', 1, true, '{"source":"DEATH_CLAIMS.md"}'::jsonb),
    (md5('0288:claim_rejection_reason:PRE_EXISTING_CONDITION')::uuid, 'claim_rejection_reason', 'PRE_EXISTING_CONDITION', 'Pre-existing condition', 2, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:claim_rejection_reason:WAITING_PERIOD')::uuid, 'claim_rejection_reason', 'WAITING_PERIOD', 'Waiting period not met', 3, true, '{"source":"HEALTH_SHORT_TERM_INSURANCE.md"}'::jsonb),
    (md5('0288:claim_rejection_reason:EXCLUSION')::uuid, 'claim_rejection_reason', 'EXCLUSION', 'Excluded event', 4, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:claim_rejection_reason:POLICY_LAPSED')::uuid, 'claim_rejection_reason', 'POLICY_LAPSED', 'Policy lapsed', 5, true, '{"source":"DISABILITY_CLAIMS.md"}'::jsonb),
    (md5('0288:claim_rejection_reason:FRAUD_SUSPECTED')::uuid, 'claim_rejection_reason', 'FRAUD_SUSPECTED', 'Fraud suspected', 6, true, '{"source":"GENERAL_CLAIMS.md"}'::jsonb),
    -- group assurance type
    (md5('0288:group_assurance_type:GROUP_LIFE')::uuid, 'group_assurance_type', 'GROUP_LIFE', 'Group life assurance', 1, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0288:group_assurance_type:GROUP_INCOME_PROTECTION')::uuid, 'group_assurance_type', 'GROUP_INCOME_PROTECTION', 'Group income protection', 2, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0288:group_assurance_type:CREDIT_ASSURANCE')::uuid, 'group_assurance_type', 'CREDIT_ASSURANCE', 'Credit assurance', 3, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0288:group_assurance_type:GROUP_FUNERAL')::uuid, 'group_assurance_type', 'GROUP_FUNERAL', 'Group funeral benefits', 4, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    (md5('0288:group_assurance_type:RETIREMENT_FUND')::uuid, 'group_assurance_type', 'RETIREMENT_FUND', 'Retirement fund', 5, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    -- business product type
    (md5('0288:business_product_type:KEY_PERSON')::uuid, 'business_product_type', 'KEY_PERSON', 'Key person insurance', 1, true, '{"source":"BUSINESS_PRODUCTS.md"}'::jsonb),
    (md5('0288:business_product_type:BUY_AND_SELL')::uuid, 'business_product_type', 'BUY_AND_SELL', 'Buy and sell insurance', 2, true, '{"source":"BUSINESS_PRODUCTS.md"}'::jsonb),
    (md5('0288:business_product_type:BUSINESS_CONTINGENCY')::uuid, 'business_product_type', 'BUSINESS_CONTINGENCY', 'Business contingency insurance', 3, true, '{"source":"BUSINESS_PRODUCTS.md"}'::jsonb),
    (md5('0288:business_product_type:BUSINESS_EXPENSE')::uuid, 'business_product_type', 'BUSINESS_EXPENSE', 'Business expense cover', 4, true, '{"source":"BUSINESS_PRODUCTS.md"}'::jsonb),
    -- insurance provider type (new: not in health provider types)
    (md5('0288:insurance_provider_type:INSURER')::uuid, 'insurance_provider_type', 'INSURER', 'Insurer', 1, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_provider_type:BROKER')::uuid, 'insurance_provider_type', 'BROKER', 'Broker', 2, true, '{"source":"INSURANCE_PRODUCTS.md"}'::jsonb),
    (md5('0288:insurance_provider_type:SCHEME_ADMINISTRATOR')::uuid, 'insurance_provider_type', 'SCHEME_ADMINISTRATOR', 'Scheme administrator', 3, true, '{"source":"CORPORATE_GROUP_ASSURANCE.md"}'::jsonb),
    -- electronic transaction basis for insurance simulation
    (md5('0288:electronic_transaction_basis:INSURANCE_SIMULATION')::uuid, 'electronic_transaction_basis', 'INSURANCE_SIMULATION', 'Synthetic insurance, impairment, claims and group assurance simulation', 23, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 19 (writing)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Synthetic data only (framework boundary B3); no live insurer, scheme, registry or supervisor connection","Namibia National Digital Health Policy 2026-2036 (health context)"],"services":["health-data-service","health-provider-service"],"status":"SIMULATION","note":"Simulation of insurance products, impairment assessment, claims, group assurance and business products with invented data. No live insurer, no real claims, no real payments. Long-Term Insurance Act, Short-Term Insurance Act, Medical Aid Funds Act 23 of 1995, Financial Advisory and Intermediary Services Act and Pension Funds Act texts not on file; product rules are stated synthetic inputs."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;