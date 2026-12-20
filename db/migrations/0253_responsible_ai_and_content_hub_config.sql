-- Responsible AI principles and content hub configuration.
-- Sandbox only: synthetic data, no connection to real regulators.
-- Rollback: delete the type_definition rows inserted here.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0253:responsible_ai_principle:TRANSPARENCY')::uuid, 'responsible_ai_principle', 'TRANSPARENCY', 'Transparency', 1, true, '{"summary":"Explain model purpose, data use, and decision logic in plain language."}'::jsonb),
    (md5('0253:responsible_ai_principle:FAIRNESS')::uuid, 'responsible_ai_principle', 'FAIRNESS', 'Fairness', 2, true, '{"summary":"Test for bias across protected groups and document mitigation."}'::jsonb),
    (md5('0253:responsible_ai_principle:ACCOUNTABILITY')::uuid, 'responsible_ai_principle', 'ACCOUNTABILITY', 'Accountability', 3, true, '{"summary":"Assign human owners for model decisions and outcomes."}'::jsonb),
    (md5('0253:responsible_ai_principle:PRIVACY')::uuid, 'responsible_ai_principle', 'PRIVACY', 'Privacy', 4, true, '{"summary":"Minimise data collection and protect personal information."}'::jsonb),
    (md5('0253:responsible_ai_principle:ROBUSTNESS')::uuid, 'responsible_ai_principle', 'ROBUSTNESS', 'Robustness', 5, true, '{"summary":"Validate model stability under stress and edge cases."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0253:content_hub_item:CASE_STUDY')::uuid, 'content_hub_item', 'CASE_STUDY', 'Case study', 1, true, '{"title":"Sandbox case study","summary":"Example sandbox journey from application to testing."}'::jsonb),
    (md5('0253:content_hub_item:GUIDE')::uuid, 'content_hub_item', 'GUIDE', 'Guide', 2, true, '{"title":"Sandbox guide","summary":"Step-by-step guide to the regulatory sandbox process."}'::jsonb),
    (md5('0253:content_hub_item:FAQ')::uuid, 'content_hub_item', 'FAQ', 'Frequently asked questions', 3, true, '{"title":"FAQ","summary":"Common questions about sandbox participation."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
