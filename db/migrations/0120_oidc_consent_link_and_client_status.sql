-- 0120_oidc_consent_link_and_client_status.sql
-- W3: a pushed authorisation request records the consent created from it, so approving the consent can find the request (challenge,
-- redirect address, nonce) without those values being parked in the consent row. Client statuses become a configured list.
-- Rollback: drop the column; delete the oauth_client_status rows.

ALTER TABLE oauth_pushed_authorization_requests ADD COLUMN consent_id UUID;
CREATE INDEX idx_oauth_par_consent ON oauth_pushed_authorization_requests (org_id, consent_id) WHERE consent_id IS NOT NULL;
COMMENT ON COLUMN oauth_pushed_authorization_requests.consent_id IS 'Consent created when the request was used; owned by consent-service, so not a database foreign key';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0120:oauth_client_status:PENDING')::uuid, 'oauth_client_status', 'PENDING', 'Registered, awaiting activation by the platform', 1, true, '{}'::jsonb),
    (md5('0120:oauth_client_status:ACTIVE')::uuid, 'oauth_client_status', 'ACTIVE', 'Active: may call the token endpoint', 2, true, '{}'::jsonb),
    (md5('0120:oauth_client_status:SUSPENDED')::uuid, 'oauth_client_status', 'SUSPENDED', 'Suspended: refused until reinstated', 3, true, '{}'::jsonb),
    (md5('0120:oauth_client_status:DELETED')::uuid, 'oauth_client_status', 'DELETED', 'Deleted by its owner', 4, true, '{}'::jsonb),
    (md5('0120:conformance_exception:ref:oauth_pushed_authorization_requests.consent_id')::uuid, 'conformance_exception', 'ref:oauth_pushed_authorization_requests.consent_id', 'Cross-service: consents are owned by consent-service, read over HTTP', 106, true, '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
