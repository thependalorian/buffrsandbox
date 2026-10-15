-- 0121_refresh_family_exception.sql
-- oauth_refresh_tokens.family_id names a family of tokens descended from one authorisation. It is a grouping identifier minted by the
-- authorisation server, not a reference to a row of another table, so it has no foreign key. Registered as an accepted exception.
-- Rollback: DELETE the type_definition row.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0121:conformance_exception:ref:oauth_refresh_tokens.family_id')::uuid, 'conformance_exception', 'ref:oauth_refresh_tokens.family_id', 'Grouping identifier: names the family of refresh tokens descended from one authorisation; it points at no table', 107, true, '{"category": "GROUPING_IDENTIFIER", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
