-- NamRA as a participating authority, and the configuration the tax, customs and e-invoicing simulations run on.
-- Mirrors 0021 and 0022 (CRAN). NamRA is not a default supervisor of any sandbox application (DEC-21): it joins when tax collection,
-- e-invoicing, customs data or trade verification apply, and it decides nothing on the platform.
-- Sources: NamRA Annual Report 2023/4 and NamRA Strategic Plan 2021 to 2026 (docs/reference/sources). Rates and brackets that the two
-- documents do not state are not invented here; they stay out of configuration until a Gazette text is supplied (gap G-045).
-- Rollback: delete the rows added here by domain, the NAMRA regulator, the namra organisation and the NAMRA to BON memorandum.

INSERT INTO regulators (id, org_id, code, name, jurisdiction, contact_email, status) VALUES
    ('b0000004-0001-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'NAMRA', 'Namibia Revenue Agency', 'NA', NULL, 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator, metadata) VALUES
    ('a0000000-0000-4000-8000-000000000023', 'Namibia Revenue Agency', 'namra', 'REGULATOR', 'ACTIVE', false,
     '{"regulator_code":"NAMRA","participant_authority":true}'::jsonb)
ON CONFLICT (org_id) DO NOTHING;

INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason, changed_at) VALUES
    ('a0000000-0000-4000-8000-000000000123', 'a0000000-0000-4000-8000-000000000023', NULL, 'ACTIVE', 'seeded_participant_authority', now())
ON CONFLICT (status_log_id) DO NOTHING;

INSERT INTO regulator_mou (id, org_id, regulator_a_code, regulator_b_code, title, signed_date, scope_summary, join_when, status, source_reference, metadata) VALUES
    ('7c89d42a-6f4c-5c9a-bb7f-787ea08375e6', 'a0000000-0000-4000-8000-000000000001', 'NAMRA', 'BON', 'Trade Verification System memorandum of agreement', '2023-10-16',
     'The Trade Verification System reconciles payment data from commercial banks with customs data to establish the actual movement of goods and the repatriation of export proceeds. Traders generate a Unique Consignment Reference and hold a trader identification number. The Annual Report states the system was introduced on 16 October 2023 and cites Government Gazette Notice No. 21 of 2024, so the date of the notice and the date of introduction differ in the source.',
     '{"rails":["trade_verification","customs_declarations","export_proceeds","bank_payment_data"]}'::jsonb, 'ACTIVE',
     'NamRA Annual Report 2023/4, section 3.4 (memorandum signed at the launch; Gazette Notice No. 21 of 2024 as cited by the report)', '{"signed_date_basis":"launch date in the report; the signing date is not stated separately"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO regulator_mou_status_log (status_log_id, org_id, mou_id, old_status, new_status, reason, changed_at) VALUES
    ('f75f1bb7-284f-5c97-b2cf-424ebb8a2559', 'a0000000-0000-4000-8000-000000000001', '7c89d42a-6f4c-5c9a-bb7f-787ea08375e6', NULL, 'ACTIVE', 'seeded_from_annual_report', now())
ON CONFLICT (status_log_id) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('7ef79bcc-c797-53e1-b37d-d0b20bbbf462', 'tax_type', 'VALUE_ADDED_TAX', 'Value added tax', 1, true, '{"category":"VALUE_ADDED_TAX","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1 (standard rate 15 percent)"}'::jsonb),
    ('a963cc80-4ac9-5805-b096-bfbcc18ef74e', 'tax_type', 'PAY_AS_YOU_EARN', 'Pay as you earn, tax on individuals', 2, true, '{"category":"INDIVIDUALS","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1"}'::jsonb),
    ('b48f6940-0bb6-5d17-b0ff-f4460916d63d', 'tax_type', 'CORPORATE_INCOME_TAX', 'Corporate income tax', 3, true, '{"category":"CORPORATE_TAX","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1"}'::jsonb),
    ('e551f7d3-1f88-5d26-ad1d-14b962e57262', 'tax_type', 'WITHHOLDING_TAX', 'Withholding tax', 4, true, '{"category":"OTHER","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1 (Other category)"}'::jsonb),
    ('57cd8d24-aea6-58a3-ac29-55c4c29d2020', 'tax_type', 'NON_RESIDENT_SHAREHOLDERS_TAX', 'Non-resident shareholders tax', 5, true, '{"category":"OTHER","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1 (Other category)"}'::jsonb),
    ('ee551621-0d3d-5d3e-a66b-f0340368eaca', 'tax_type', 'STAMP_DUTY', 'Stamp duty', 6, true, '{"category":"OTHER","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1 (Other category)"}'::jsonb),
    ('db491734-b427-5cae-b0c2-1d59395f715d', 'tax_type', 'TRANSFER_DUTY', 'Transfer duty', 7, true, '{"category":"OTHER","administered_by":"DOMESTIC_TAXES","source":"NamRA Annual Report 2023/4, section 1 (Other category)"}'::jsonb),
    ('6f7f3e8f-379e-5116-8718-c3d6ba38acc9', 'tax_type', 'PETROLEUM_TAX', 'Petroleum tax', 8, true, '{"category":"OTHER","administered_by":"DOMESTIC_TAXES","source":"NamRA Strategic Plan 2021 to 2026, executive summary (revenue law administered by NamRA)"}'::jsonb),
    ('683c2c7e-246e-528e-afaa-9b40e66d97c9', 'tax_type', 'ENVIRONMENTAL_LEVY', 'Environmental levy', 9, true, '{"category":"OTHER","administered_by":"CUSTOMS_AND_EXCISE","source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb),
    ('1748269b-7d4d-53a7-ad59-3d6a788db988', 'tax_type', 'FUEL_LEVY', 'Fuel levy', 10, true, '{"category":"OTHER","administered_by":"CUSTOMS_AND_EXCISE","source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb),
    ('df66f5ca-6cc4-5b9a-9019-7a82edb03454', 'tax_type', 'EXPORT_LEVY', 'Export levy', 11, true, '{"category":"OTHER","administered_by":"CUSTOMS_AND_EXCISE","source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('008f9e38-6420-5479-8515-cf84cccbc569', 'tax_category', 'INDIVIDUALS', 'Individuals', 1, true, '{"source":"NamRA Annual Report 2023/4, Figure 4"}'::jsonb),
    ('e9634602-da02-59db-b892-fe89d3e5de26', 'tax_category', 'CORPORATE_TAX', 'Corporate tax', 2, true, '{"source":"NamRA Annual Report 2023/4, Figure 4"}'::jsonb),
    ('0f784b5f-4198-56fd-ad37-16967e684be8', 'tax_category', 'VALUE_ADDED_TAX', 'Value added tax', 3, true, '{"source":"NamRA Annual Report 2023/4, Figure 4"}'::jsonb),
    ('f5f349fc-a02b-5f02-bd22-86db5292c237', 'tax_category', 'INTERNATIONAL_TAX', 'International tax', 4, true, '{"source":"NamRA Annual Report 2023/4, Figure 4"}'::jsonb),
    ('be7d7a35-fed4-5de4-9215-a42b0559dcb5', 'tax_category', 'OTHER', 'Other', 5, true, '{"source":"NamRA Annual Report 2023/4, Figure 4"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('bd65feeb-52f1-50ce-9b34-d44fa3c2b84c', 'taxpayer_type', 'INDIVIDUAL', 'Individual', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('299e4d04-3d86-530f-b0e9-7ab143de2d6e', 'taxpayer_type', 'BUSINESS', 'Business', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('e0beed12-aed7-5f7d-85e3-6b189774b31b', 'taxpayer_status', 'REGISTERED', 'Registered', 1, true, '{"next":["SUSPENDED","DEREGISTERED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('adf4128d-51fc-579d-9fda-0385a0fc3ca7', 'taxpayer_status', 'SUSPENDED', 'Suspended', 2, true, '{"next":["REGISTERED","DEREGISTERED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('2f52bfa7-ac6b-5fd8-9a36-e4a35da3fc94', 'taxpayer_status', 'DEREGISTERED', 'Deregistered', 3, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('42b0afeb-b7b9-56d7-ad0d-b3e8f856e43f', 'tax_account_status', 'ACTIVE', 'Active', 1, true, '{"next":["CLOSED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('d93b96d6-5747-5958-86fe-37d34c5392e5', 'tax_account_status', 'CLOSED', 'Closed', 2, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('73a4789b-35b7-5765-8fd8-4a525eb209a3', 'tax_return_status', 'DRAFT', 'Draft', 1, true, '{"next":["FILED","OVERDUE"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('a02d809c-ef9a-537b-8126-37ac11727978', 'tax_return_status', 'OVERDUE', 'Overdue', 2, true, '{"next":["FILED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('d08551ee-5aa5-5397-a292-61eec0665011', 'tax_return_status', 'FILED', 'Filed', 3, true, '{"next":["ASSESSED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('2dc0f694-ffcc-5e1c-811f-f9a050dec3a4', 'tax_return_status', 'ASSESSED', 'Assessed', 4, true, '{"next":["CLOSED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('0a815758-89a7-50a3-8c49-0d52165fee4b', 'tax_return_status', 'CLOSED', 'Closed', 5, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('5f91b5cf-8c27-59f5-9e1f-c47e2a33cd40', 'tax_assessment_status', 'ISSUED', 'Issued', 1, true, '{"next":["PART_PAID","PAID","IN_ARREARS"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('0f7d5b84-2bf0-5182-a4fc-3850cdea851e', 'tax_assessment_status', 'PART_PAID', 'Part paid', 2, true, '{"next":["PAID","IN_ARREARS"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('af140f04-895d-571b-a193-e53b9ad69cdb', 'tax_assessment_status', 'PAID', 'Paid', 3, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('9aef4ff0-bad1-5e20-9395-88aebc3aff97', 'tax_assessment_status', 'IN_ARREARS', 'In arrears', 4, true, '{"next":["PART_PAID","PAID","SETTLED_UNDER_AMNESTY"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('a331f7bb-3bd0-52ac-b650-ccc62ebc357c', 'tax_assessment_status', 'SETTLED_UNDER_AMNESTY', 'Settled under the amnesty programme', 5, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('1e7b6099-83c6-5fd7-b247-e36b596fc682', 'tax_payment_status', 'INITIATED', 'Initiated', 1, true, '{"next":["ACCEPTED","FAILED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('92bc95bc-2eb6-5a1a-9afd-4a67dd37d4fa', 'tax_payment_status', 'ACCEPTED', 'Accepted by the bank, not settled', 2, true, '{"next":["SETTLED","FAILED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('b88a170b-2e7c-5a1c-b062-19479d2216bf', 'tax_payment_status', 'SETTLED', 'Settled', 3, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('bbce0e68-d0c7-5940-a232-af84f62f1f94', 'tax_payment_status', 'FAILED', 'Failed', 4, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('2b7c1214-75c8-5ec4-a6ef-7bb12002135b', 'tax_payment_kind', 'PAYMENT', 'Payment', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('762fcb5d-cab0-5918-b0e4-41416d665c62', 'tax_payment_kind', 'REVERSAL', 'Reversal, a new row that references the original', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('7f19ec16-90b4-579e-95e3-278e83d9dbdb', 'tax_refund_status', 'CLAIMED', 'Claimed', 1, true, '{"next":["UNDER_VERIFICATION","REJECTED"],"source":"NamRA Annual Report 2023/4, section 1 (refunds follow audits and verifications)"}'::jsonb),
    ('73a0eded-267d-57eb-97ce-0dbc1ff304a1', 'tax_refund_status', 'UNDER_VERIFICATION', 'Under verification', 2, true, '{"next":["APPROVED","REJECTED"],"source":"NamRA Annual Report 2023/4, section 1 (refunds follow audits and verifications)"}'::jsonb),
    ('a9991648-a556-5acd-90e2-7dcb367d68a0', 'tax_refund_status', 'APPROVED', 'Approved', 3, true, '{"next":["PAID"],"source":"NamRA Annual Report 2023/4, section 1 (refunds follow audits and verifications)"}'::jsonb),
    ('fcbcbc62-7ecf-500c-b236-4e7d30cc8d10', 'tax_refund_status', 'PAID', 'Paid', 4, true, '{"next":[],"source":"NamRA Annual Report 2023/4, section 1 (refunds follow audits and verifications)"}'::jsonb),
    ('ec34813a-78a0-5027-b157-5a26b567135a', 'tax_refund_status', 'REJECTED', 'Rejected', 5, true, '{"next":[],"source":"NamRA Annual Report 2023/4, section 1 (refunds follow audits and verifications)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('238d0f67-53e4-551c-8c4a-a05f9156ab01', 'tax_amnesty_status', 'ENROLLED', 'Enrolled', 1, true, '{"next":["CAPITAL_SETTLED","LAPSED"],"source":"NamRA Annual Report 2023/4, section 2.2 (penalties and interest written off once the capital is settled)"}'::jsonb),
    ('f218a467-6fe6-5eb4-bbec-ed660c719cd7', 'tax_amnesty_status', 'CAPITAL_SETTLED', 'Capital settled', 2, true, '{"next":["WAIVER_APPLIED"],"source":"NamRA Annual Report 2023/4, section 2.2 (penalties and interest written off once the capital is settled)"}'::jsonb),
    ('3d1213ac-1e29-51ee-8ad2-eb0eef753ee2', 'tax_amnesty_status', 'WAIVER_APPLIED', 'Penalties and interest written off', 3, true, '{"next":[],"source":"NamRA Annual Report 2023/4, section 2.2 (penalties and interest written off once the capital is settled)"}'::jsonb),
    ('5538e762-d11f-5ca7-afdc-7366e6e27503', 'tax_amnesty_status', 'LAPSED', 'Lapsed', 4, true, '{"next":[],"source":"NamRA Annual Report 2023/4, section 2.2 (penalties and interest written off once the capital is settled)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('165a1d39-80b6-5e9d-a7b7-4c78acf5c50c', 'tax_clearance_status', 'ISSUED', 'Issued', 1, true, '{"next":["EXPIRED","REVOKED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('35dc601a-6dbe-588b-84dc-770a51f89226', 'tax_clearance_status', 'EXPIRED', 'Expired', 2, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('f5833fe7-f2d4-5f85-ae85-e495206b5dd8', 'tax_clearance_status', 'REVOKED', 'Revoked', 3, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('27d23dc5-64d8-5660-8301-46353bd9f006', 'tax_filing_channel', 'ELECTRONIC_FILING', 'Electronic filing', 1, true, '{"source":"NamRA Annual Report 2023/4, section 2.1 (e-filers on the tax administration system)"}'::jsonb),
    ('6b692fee-7243-5833-8be7-cd529fd87379', 'tax_filing_channel', 'SERVICE_OFFICE', 'Service office', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('6058adc8-33bf-5f6c-9b90-0483c9235afb', 'tax_policy', 'VAT_STANDARD_RATE', 'Standard rate of value added tax, in percent', 1, true, '{"value":15,"unit":"percent","source":"NamRA Annual Report 2023/4, section 1"}'::jsonb),
    ('c70e66e3-a8bb-511a-a561-da501550eaf5', 'tax_policy', 'AMNESTY_WINDOW_START', 'First day of the final tax amnesty programme', 2, true, '{"value":"2023-04-01","unit":"date","source":"NamRA Annual Report 2023/4, section 2.2"}'::jsonb),
    ('21c44752-4b8a-5d7c-826d-ef4704be402d', 'tax_policy', 'AMNESTY_WINDOW_END', 'Last day of the final tax amnesty programme', 3, true, '{"value":"2024-10-31","unit":"date","source":"NamRA Annual Report 2023/4, section 2.2","note":"The window has closed in the real world. A scenario may supply its own window; this row records the real one."}'::jsonb),
    ('1e22d6eb-ad3a-58bf-8c5e-74baae4d8ac6', 'tax_policy', 'CLEARANCE_VALIDITY_DAYS', 'Days a simulated tax clearance certificate stays valid', 4, true, '{"value":90,"unit":"days","source":"BUFFR_SANDBOX_FRAMEWORK","simulation":true,"note":"The reports state no validity period. Replace with the published value (gap G-045)."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('da6bd553-2c77-5ab9-8bb5-dc9b4b2787d1', 'revenue_performance_indicator', 'ON_TIME_FILING_RATE', 'On-time filing rate', 1, true, '{"baseline":null,"target_2024_25":75,"target_2025_26":90,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('5af7cd75-715c-517d-bbac-c1ddfbde7385', 'revenue_performance_indicator', 'ON_TIME_PAYMENT_RATE', 'On-time payment rate', 2, true, '{"baseline":null,"target_2024_25":75,"target_2025_26":90,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('e1dd9e19-5c89-5ae4-b80d-884204ddfa72', 'revenue_performance_indicator', 'ACCURATE_REPORTING_RATE', 'Accurate reporting rate', 3, true, '{"baseline":null,"target_2024_25":75,"target_2025_26":90,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('4c3baf73-3ebf-5a28-860d-11708684686b', 'revenue_performance_indicator', 'TAXPAYER_COMPLIANCE_LEVEL', 'Level of taxpayer compliance', 4, true, '{"baseline":48,"target_two_year":75,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('20d80055-eec8-5440-8341-355f8fe91df0', 'revenue_performance_indicator', 'DIGITAL_TRANSFORMATION_RATE', 'Rate of digital transformation strategy', 5, true, '{"baseline":60.4,"target_2024_25":75,"target_2025_26":100,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('fe207078-6642-56d2-b6f1-bd92c3345bc4', 'revenue_performance_indicator', 'ICT_AVAILABILITY_RATE', 'Availability and functionality rate of ICT infrastructure', 6, true, '{"baseline":90,"target_2024_25":95,"target_2025_26":98,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('2e404817-2520-5afc-a16e-b1b31932dd4a', 'revenue_performance_indicator', 'PAPERLESS_IMPLEMENTATION_RATE', 'Implementation rate of the paperless environment', 7, true, '{"baseline":30,"target_2024_25":100,"target_2025_26":100,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb),
    ('05d62c20-b300-5a90-a4e6-808b70f02764', 'revenue_performance_indicator', 'DATA_STRATEGY_IMPLEMENTATION', 'Implementation level of the data strategy', 8, true, '{"baseline":15,"target_2024_25":50,"target_2025_26":100,"unit":"percent","source":"NamRA Strategic Plan 2021 to 2026, Strategy Execution tables"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('23ef68bb-e6d0-53af-827d-22e445b5b396', 'revenue_reference_figure', 'REGISTERED_TAXPAYERS', 'Registered taxpayers', 1, true, '{"value":954966,"unit":"count","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('b3af6cf6-b154-5f92-81b4-24c5685620fe', 'revenue_reference_figure', 'ELECTRONIC_FILERS', 'Taxpayers registered as e-filers', 2, true, '{"value":477164,"unit":"count","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('02f3ca9a-97d3-54ec-98b5-8570ecc0e750', 'revenue_reference_figure', 'ACTIVE_TAX_ACCOUNTS', 'Active tax accounts', 3, true, '{"value":1003774,"unit":"count","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('2ef21a5f-8600-56c0-9065-f2df35ccc3ca', 'revenue_reference_figure', 'NET_REVENUE_NAD', 'Net revenue collected', 4, true, '{"value":77000000000,"unit":"nad","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('4f6d334e-7107-51bf-a910-c70ceb237ac9', 'revenue_reference_figure', 'DOMESTIC_NET_REVENUE_NAD', 'Net domestic tax revenue', 5, true, '{"value":49100000000,"unit":"nad","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('317d7ed5-35c3-5778-9bf2-1fc914eab171', 'revenue_reference_figure', 'CUSTOMS_EXCISE_NET_REVENUE_NAD', 'Net customs and excise revenue', 6, true, '{"value":27939469494,"unit":"nad","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('e16c621d-fe71-560b-aa69-29d867edb419', 'revenue_reference_figure', 'SACU_RECEIPTS_NAD', 'Southern African Customs Union receipts', 7, true, '{"value":24347552976,"unit":"nad","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('4ae0a07d-937e-5ab4-8ec4-f57ec71becd1', 'revenue_reference_figure', 'REFUNDS_NAD', 'Refunds paid to taxpayers', 8, true, '{"value":10900000000,"unit":"nad","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('752552ef-ea78-5e28-bae7-73fbeb9d2a58', 'revenue_reference_figure', 'TOTAL_TAX_DEBT_NAD', 'Total debt owed to NamRA', 9, true, '{"value":79300000000,"unit":"nad","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb),
    ('155bd120-7cf4-56e9-96c3-773c24d1fb07', 'revenue_reference_figure', 'AMNESTY_PARTICIPANTS', 'Taxpayers registered in the amnesty programme', 10, true, '{"value":89398,"unit":"count","as_at":"2024-03-31","source":"NamRA Annual Report 2023/4, highlights and sections 1 to 2"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
