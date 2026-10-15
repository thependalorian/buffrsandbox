-- 0108_consent_records_compatibility.sql
-- M3-1 (DEC-19): open banking consents and data-share consents become one table, consent_records, with consent_type_code.
-- See docs/migrations/M3-1-consent-merge.md. Non-destructive: the old tables stay (frozen, dropped in M5); rows are copied with the same ids;
-- two compatibility views give the old column shapes; foreign keys of the log, shares, tokens and codes move to the new table.
-- Rollback: repoint the services to the old tables, RENAME COLUMN consent_id back to request_id / consent_request_id, restore the old foreign keys, DROP VIEW the two views, DROP TABLE consent_records.

CREATE TABLE consent_records (
    id                VARCHAR(36) PRIMARY KEY,
    org_id            VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    consent_type_code VARCHAR(64) NOT NULL,
    status            VARCHAR(50) NOT NULL,
    subject_ref       VARCHAR(255),
    user_id           VARCHAR(36) REFERENCES users (id),
    grantee_org_id    VARCHAR(36) REFERENCES organizations (org_id),
    oauth_client_id   VARCHAR(36),
    institution_code  VARCHAR(50),
    scope_code        VARCHAR(64),
    scopes            JSONB NOT NULL DEFAULT '[]'::jsonb,
    purpose           TEXT,
    requested_at      TIMESTAMPTZ,
    authorized_at     TIMESTAMPTZ,
    decided_at        TIMESTAMPTZ,
    decided_reason    TEXT,
    expires_at        TIMESTAMPTZ,
    metadata          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_consent_records_status ON consent_records (org_id, consent_type_code, status) WHERE deleted_at IS NULL;

-- Status values of both lifecycles live in one domain.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m3:consent_status:AWAITING_AUTHORIZATION')::uuid, 'consent_status', 'AWAITING_AUTHORIZATION', 'Awaiting authorization', 6, true, '{}'::jsonb),
    (md5('m3:consent_status:AUTHORIZED')::uuid, 'consent_status', 'AUTHORIZED', 'Authorized', 7, true, '{}'::jsonb),
    (md5('m3:consent_status:REJECTED')::uuid, 'consent_status', 'REJECTED', 'Rejected', 8, true, '{}'::jsonb),
    (md5('m3:consent_status:CONSUMED')::uuid, 'consent_status', 'CONSUMED', 'Consumed', 9, true, '{}'::jsonb),
    (md5('m3:consent_type:OPEN_BANKING')::uuid, 'consent_type', 'OPEN_BANKING', 'Open banking', 1, true, '{}'::jsonb),
    (md5('m3:consent_type:DATA_SHARE')::uuid, 'consent_type', 'DATA_SHARE', 'Data share', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- backfill (idempotent; same ids)
INSERT INTO consent_records (id, org_id, consent_type_code, status, subject_ref, grantee_org_id, scope_code, purpose, requested_at, decided_at, decided_reason, expires_at, metadata, created_at, updated_at, deleted_at)
SELECT r.id, r.org_id, 'DATA_SHARE', r.status, r.subject_ref, r.grantee_org_id, r.scope_code, r.purpose, r.requested_at, r.decided_at, r.decided_reason, r.expires_at, r.metadata, r.created_at, r.updated_at, r.deleted_at
FROM consent_requests r WHERE NOT EXISTS (SELECT 1 FROM consent_records c WHERE c.id = r.id);

INSERT INTO consent_records (id, org_id, consent_type_code, status, user_id, oauth_client_id, institution_code, scopes, requested_at, authorized_at, expires_at, metadata, created_at, updated_at, deleted_at)
SELECT o.id, o.org_id, 'OPEN_BANKING', o.status, o.user_id, o.oauth_client_id, o.institution_code, o.scopes, o.created_at, o.authorized_at, o.expires_at, o.metadata, o.created_at, o.updated_at, o.deleted_at
FROM open_banking_consents o WHERE NOT EXISTS (SELECT 1 FROM consent_records c WHERE c.id = o.id);

-- one status log: consent_status_log, keyed by consent_id
ALTER TABLE consent_status_log DROP CONSTRAINT consent_status_log_request_id_fkey;
ALTER TABLE consent_status_log RENAME COLUMN request_id TO consent_id;
INSERT INTO consent_status_log (status_log_id, org_id, consent_id, old_status, new_status, reason, changed_by_user_id, changed_at)
SELECT l.status_log_id, l.org_id, l.consent_id, l.old_status, l.new_status, l.reason, l.changed_by_user_id, l.changed_at
FROM open_banking_consent_status_log l WHERE NOT EXISTS (SELECT 1 FROM consent_status_log x WHERE x.status_log_id = l.status_log_id);
ALTER TABLE consent_status_log ADD CONSTRAINT consent_status_log_consent_id_fkey FOREIGN KEY (consent_id) REFERENCES consent_records (id);

-- data shares, tokens and codes point at the one table
ALTER TABLE consent_data_shares DROP CONSTRAINT consent_data_shares_consent_request_id_fkey;
ALTER TABLE consent_data_shares RENAME COLUMN consent_request_id TO consent_id;
ALTER TABLE consent_data_shares ADD CONSTRAINT consent_data_shares_consent_id_fkey FOREIGN KEY (consent_id) REFERENCES consent_records (id);
ALTER TABLE oauth_access_tokens DROP CONSTRAINT oauth_access_tokens_consent_id_fkey;
ALTER TABLE oauth_access_tokens ADD CONSTRAINT oauth_access_tokens_consent_id_fkey FOREIGN KEY (consent_id) REFERENCES consent_records (id);
ALTER TABLE oauth_authorization_codes DROP CONSTRAINT oauth_authorization_codes_consent_id_fkey;
ALTER TABLE oauth_authorization_codes ADD CONSTRAINT oauth_authorization_codes_consent_id_fkey FOREIGN KEY (consent_id) REFERENCES consent_records (id);

-- compatibility views: the old shapes, read from the target
CREATE VIEW consent_requests_compat AS
SELECT id, org_id, subject_ref, grantee_org_id, scope_code, purpose, status, requested_at, decided_at, decided_reason, expires_at, metadata, created_at, updated_at, deleted_at
FROM consent_records WHERE consent_type_code = 'DATA_SHARE';
CREATE VIEW open_banking_consents_compat AS
SELECT id, org_id, oauth_client_id, institution_code, user_id, scopes, status, expires_at, authorized_at, metadata, created_at, updated_at, deleted_at
FROM consent_records WHERE consent_type_code = 'OPEN_BANKING';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('conformance_exception:ref:consent_records.oauth_client_id')::uuid, 'conformance_exception', 'ref:consent_records.oauth_client_id', 'Cross-service: oauth clients are owned by open-banking-service', 1, true, '{"category": "CROSS_SERVICE_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb),
    (md5('conformance_exception:missing_status_log:consent_requests')::uuid, 'conformance_exception', 'missing_status_log:consent_requests', 'Frozen by M3-1: its log now belongs to consent_records; the table is dropped in M5', 2, true, '{"category": "FROZEN_PENDING_DROP", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

COMMENT ON TABLE open_banking_consents IS 'FROZEN since migration 0108 (M3-1): rows moved to consent_records (type OPEN_BANKING); read through open_banking_consents_compat; dropped in M5';
COMMENT ON TABLE consent_requests IS 'FROZEN since migration 0108 (M3-1): rows moved to consent_records (type DATA_SHARE); read through consent_requests_compat; dropped in M5';
COMMENT ON TABLE open_banking_consent_status_log IS 'FROZEN since migration 0108 (M3-1): rows copied into consent_status_log; dropped in M5';

COMMENT ON TABLE consent_records IS 'domain: 21 Consent records; class: confidential; stateful: yes';
COMMENT ON COLUMN consent_records.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN consent_records.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN consent_records.consent_type_code IS 'Code from the type_definition domain for consent type';
COMMENT ON COLUMN consent_records.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN consent_records.subject_ref IS 'Subject ref';
COMMENT ON COLUMN consent_records.user_id IS 'Reference to user';
COMMENT ON COLUMN consent_records.grantee_org_id IS 'Reference to grantee org';
COMMENT ON COLUMN consent_records.oauth_client_id IS 'Reference to oauth client';
COMMENT ON COLUMN consent_records.institution_code IS 'Code from the type_definition domain for institution';
COMMENT ON COLUMN consent_records.scope_code IS 'Code from the type_definition domain for scope';
COMMENT ON COLUMN consent_records.scopes IS 'Scopes';
COMMENT ON COLUMN consent_records.purpose IS 'Purpose';
COMMENT ON COLUMN consent_records.requested_at IS 'Time: requested';
COMMENT ON COLUMN consent_records.authorized_at IS 'Time: authorized';
COMMENT ON COLUMN consent_records.decided_at IS 'Time: decided';
COMMENT ON COLUMN consent_records.decided_reason IS 'Decided reason';
COMMENT ON COLUMN consent_records.expires_at IS 'Time: expires';
COMMENT ON COLUMN consent_records.metadata IS 'Free-form attributes';
COMMENT ON COLUMN consent_records.created_at IS 'When the row was created';
COMMENT ON COLUMN consent_records.updated_at IS 'When the row last changed';
COMMENT ON COLUMN consent_records.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON COLUMN consent_status_log.consent_id IS 'Reference to the consent record (consent_records.id)';
COMMENT ON COLUMN consent_data_shares.consent_id IS 'Reference to the consent record (consent_records.id)';
