-- Synthetic party types for the crowdfunding and peer-to-peer lending cohort: issuers, three investor classes, platform operators, borrowers and lenders.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('f69b770f-ab89-46c4-a203-c9e34ebd685e', 'synthetic_party_type', 'ISSUER', 'Crowdfunding issuer: a business raising money through a platform', 10, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb),
    ('7f97ac52-71be-45d7-96ad-71f884f0dbd9', 'synthetic_party_type', 'RETAIL_INVESTOR', 'Retail investor in crowdfunding offers', 11, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb),
    ('c33a6e4e-5f73-4fa7-91f8-0e8085f3897a', 'synthetic_party_type', 'SOPHISTICATED_INVESTOR', 'Sophisticated investor in crowdfunding offers', 12, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb),
    ('74113aaf-b7f7-4319-b147-e5708cbe1ee5', 'synthetic_party_type', 'HIGH_NET_WORTH_INVESTOR', 'High net worth investor in crowdfunding offers', 13, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb),
    ('f2158691-7c18-41e9-a230-1a0f01fba981', 'synthetic_party_type', 'CROWDFUNDING_OPERATOR', 'Crowdfunding platform operator', 14, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb),
    ('cad82a59-5bcc-4807-945a-a8c14ca37632', 'synthetic_party_type', 'P2P_BORROWER', 'Borrower on a peer-to-peer lending platform', 15, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb),
    ('310a8101-1c58-44d4-a77a-f9b566482ad2', 'synthetic_party_type', 'P2P_LENDER', 'Lender on a peer-to-peer lending platform', 16, true, '{"cohort": "CF_P2P", "synthetic": true}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
