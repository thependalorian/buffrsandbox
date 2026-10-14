-- 0098_access_grants_and_synthetic_parties.sql
-- Access grants (break-glass becomes a grant type in M3), synthetic parties, cards and programmes, rail participants (target domains 2, 14 to 20, 31 to 34). Additive: the current tables stay in use until M3 moves their data.
-- Generated from db/target/schema.sql (approved under DEC-17). Keys are VARCHAR(36) like the current schema; they become UUID in phase M4 together with every other key.
-- Rollback: DROP TABLE the tables created here in reverse order (they are empty and unused until M3 or later) and DELETE the type_definition rows added.

CREATE TABLE access_grants (
    id                   VARCHAR(36) PRIMARY KEY,
    org_id               VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    grant_type_code      VARCHAR(64) NOT NULL,
    grantee_user_id      VARCHAR(36) NOT NULL REFERENCES users (id),
    role_code            VARCHAR(64),
    mandate_ref          TEXT NOT NULL,
    status               VARCHAR(50) NOT NULL,
    requested_by_user_id VARCHAR(36) NOT NULL REFERENCES users (id),
    decided_by_user_id   VARCHAR(36) REFERENCES users (id),
    decided_at           TIMESTAMPTZ,
    expires_at           TIMESTAMPTZ NOT NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at           TIMESTAMPTZ
);
CREATE INDEX idx_access_grants_grantee ON access_grants (org_id, grantee_user_id, status) WHERE deleted_at IS NULL;

CREATE TABLE access_grant_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    access_grant_id    VARCHAR(36) NOT NULL REFERENCES access_grants (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_access_grant_status_log_g ON access_grant_status_log (org_id, access_grant_id, changed_at);

CREATE TABLE synthetic_parties (
    id               VARCHAR(36) PRIMARY KEY,
    org_id           VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    party_type_code  VARCHAR(64) NOT NULL,
    institution_code VARCHAR(50) NOT NULL,
    external_ref     VARCHAR(100) NOT NULL,
    display_name     VARCHAR(255) NOT NULL,
    segment          VARCHAR(50),
    parent_party_id  VARCHAR(36) REFERENCES synthetic_parties (id),
    metadata         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_synthetic_parties_ref ON synthetic_parties (org_id, institution_code, external_ref) WHERE deleted_at IS NULL;

CREATE TABLE synthetic_cards (
    id          VARCHAR(36) PRIMARY KEY,
    org_id      VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    party_id    VARCHAR(36) NOT NULL REFERENCES synthetic_parties (id),
    account_id  VARCHAR(36) REFERENCES bank_accounts (id),
    scheme_code VARCHAR(64) NOT NULL,
    token_hash  CHAR(64) NOT NULL,
    status      VARCHAR(50) NOT NULL,
    expires_on  DATE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_synthetic_cards_token ON synthetic_cards (org_id, token_hash) WHERE deleted_at IS NULL;

CREATE TABLE synthetic_card_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    synthetic_card_id             VARCHAR(36) NOT NULL REFERENCES synthetic_cards (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_synthetic_card_status_log_p ON synthetic_card_status_log (org_id, synthetic_card_id, changed_at);

CREATE TABLE synthetic_programmes (
    id                  VARCHAR(36) PRIMARY KEY,
    org_id              VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    programme_type_code VARCHAR(64) NOT NULL,
    code                VARCHAR(100) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    metadata            JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_synthetic_programmes_code ON synthetic_programmes (org_id, code) WHERE deleted_at IS NULL;

CREATE TABLE rail_participants (
    id               VARCHAR(36) PRIMARY KEY,
    org_id           VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    rail_code        VARCHAR(64) NOT NULL,
    participant_code VARCHAR(64) NOT NULL,
    display_name     VARCHAR(255) NOT NULL,
    role_code        VARCHAR(64),
    country_code     CHAR(2),
    active           BOOLEAN NOT NULL DEFAULT true,
    metadata         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_rail_participants_code ON rail_participants (org_id, rail_code, participant_code) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:grant_type:BREAK_GLASS')::uuid, 'grant_type', 'BREAK_GLASS', 'Break glass', 1, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:access_grant_status:REQUESTED')::uuid, 'access_grant_status', 'REQUESTED', 'Requested', 1, true, '{}'::jsonb),
    (md5('m1:access_grant_status:APPROVED')::uuid, 'access_grant_status', 'APPROVED', 'Approved', 2, true, '{}'::jsonb),
    (md5('m1:access_grant_status:DENIED')::uuid, 'access_grant_status', 'DENIED', 'Denied', 3, true, '{}'::jsonb),
    (md5('m1:access_grant_status:REVOKED')::uuid, 'access_grant_status', 'REVOKED', 'Revoked', 4, true, '{}'::jsonb),
    (md5('m1:access_grant_status:EXPIRED')::uuid, 'access_grant_status', 'EXPIRED', 'Expired', 5, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:synthetic_party_type:PERSON')::uuid, 'synthetic_party_type', 'PERSON', 'Person', 1, true, '{}'::jsonb),
    (md5('m1:synthetic_party_type:BUSINESS')::uuid, 'synthetic_party_type', 'BUSINESS', 'Business', 2, true, '{}'::jsonb),
    (md5('m1:synthetic_party_type:HOUSEHOLD')::uuid, 'synthetic_party_type', 'HOUSEHOLD', 'Household', 3, true, '{}'::jsonb),
    (md5('m1:synthetic_party_type:AGENT')::uuid, 'synthetic_party_type', 'AGENT', 'Agent', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:rail_code:NAMCLEAR')::uuid, 'rail_code', 'NAMCLEAR', 'Namclear', 1, true, '{}'::jsonb),
    (md5('m1:rail_code:NISS')::uuid, 'rail_code', 'NISS', 'Niss', 2, true, '{}'::jsonb),
    (md5('m1:rail_code:IPS')::uuid, 'rail_code', 'IPS', 'Ips', 3, true, '{}'::jsonb),
    (md5('m1:rail_code:SADC_RTGS')::uuid, 'rail_code', 'SADC_RTGS', 'Sadc rtgs', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

COMMENT ON TABLE access_grants IS 'domain: 2 Users, sessions and access grants; class: internal; stateful: yes';
COMMENT ON COLUMN access_grants.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN access_grants.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN access_grants.grant_type_code IS 'Code from the type_definition domain for grant type';
COMMENT ON COLUMN access_grants.grantee_user_id IS 'User: grantee';
COMMENT ON COLUMN access_grants.role_code IS 'Code from the type_definition domain for role';
COMMENT ON COLUMN access_grants.mandate_ref IS 'Mandate ref';
COMMENT ON COLUMN access_grants.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN access_grants.requested_by_user_id IS 'User: requested by';
COMMENT ON COLUMN access_grants.decided_by_user_id IS 'User: decided by';
COMMENT ON COLUMN access_grants.decided_at IS 'Time: decided';
COMMENT ON COLUMN access_grants.expires_at IS 'Time: expires';
COMMENT ON COLUMN access_grants.created_at IS 'When the row was created';
COMMENT ON COLUMN access_grants.updated_at IS 'When the row last changed';
COMMENT ON COLUMN access_grants.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE access_grant_status_log IS 'domain: 2 Users, sessions and access grants; class: audit; stateful: event';
COMMENT ON COLUMN access_grant_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN access_grant_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN access_grant_status_log.access_grant_id IS 'Reference to access grant';
COMMENT ON COLUMN access_grant_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN access_grant_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN access_grant_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN access_grant_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN access_grant_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE synthetic_parties IS 'domain: 14 Synthetic persons and parties; class: internal; stateful: no';
COMMENT ON COLUMN synthetic_parties.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN synthetic_parties.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN synthetic_parties.party_type_code IS 'Code from the type_definition domain for party type';
COMMENT ON COLUMN synthetic_parties.institution_code IS 'Code from the type_definition domain for institution';
COMMENT ON COLUMN synthetic_parties.external_ref IS 'External ref';
COMMENT ON COLUMN synthetic_parties.display_name IS 'Display name';
COMMENT ON COLUMN synthetic_parties.segment IS 'Segment';
COMMENT ON COLUMN synthetic_parties.parent_party_id IS 'Reference to parent party';
COMMENT ON COLUMN synthetic_parties.metadata IS 'Free-form attributes';
COMMENT ON COLUMN synthetic_parties.created_at IS 'When the row was created';
COMMENT ON COLUMN synthetic_parties.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE synthetic_cards IS 'domain: 14 Synthetic persons and parties; class: internal; stateful: yes';
COMMENT ON COLUMN synthetic_cards.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN synthetic_cards.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN synthetic_cards.party_id IS 'Reference to party';
COMMENT ON COLUMN synthetic_cards.account_id IS 'Reference to account';
COMMENT ON COLUMN synthetic_cards.scheme_code IS 'Code from the type_definition domain for scheme';
COMMENT ON COLUMN synthetic_cards.token_hash IS 'Hash of token; the value itself is not stored';
COMMENT ON COLUMN synthetic_cards.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN synthetic_cards.expires_on IS 'Expires on';
COMMENT ON COLUMN synthetic_cards.created_at IS 'When the row was created';
COMMENT ON COLUMN synthetic_cards.updated_at IS 'When the row last changed';
COMMENT ON COLUMN synthetic_cards.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE synthetic_card_status_log IS 'domain: 14 Synthetic persons and parties; class: audit; stateful: event';
COMMENT ON COLUMN synthetic_card_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN synthetic_card_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN synthetic_card_status_log.synthetic_card_id IS 'Reference to synthetic card';
COMMENT ON COLUMN synthetic_card_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN synthetic_card_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN synthetic_card_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN synthetic_card_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN synthetic_card_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE synthetic_programmes IS 'domain: 14 Synthetic persons and parties; class: internal; stateful: no';
COMMENT ON COLUMN synthetic_programmes.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN synthetic_programmes.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN synthetic_programmes.programme_type_code IS 'Code from the type_definition domain for programme type';
COMMENT ON COLUMN synthetic_programmes.code IS 'Code';
COMMENT ON COLUMN synthetic_programmes.name IS 'Name';
COMMENT ON COLUMN synthetic_programmes.metadata IS 'Free-form attributes';
COMMENT ON COLUMN synthetic_programmes.created_at IS 'When the row was created';
COMMENT ON COLUMN synthetic_programmes.updated_at IS 'When the row last changed';
COMMENT ON COLUMN synthetic_programmes.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE rail_participants IS 'domain: 31-34 NPS rail participants; class: internal; stateful: no';
COMMENT ON COLUMN rail_participants.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN rail_participants.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN rail_participants.rail_code IS 'Code from the type_definition domain for rail';
COMMENT ON COLUMN rail_participants.participant_code IS 'Code from the type_definition domain for participant';
COMMENT ON COLUMN rail_participants.display_name IS 'Display name';
COMMENT ON COLUMN rail_participants.role_code IS 'Code from the type_definition domain for role';
COMMENT ON COLUMN rail_participants.country_code IS 'Code from the type_definition domain for country';
COMMENT ON COLUMN rail_participants.active IS 'Active';
COMMENT ON COLUMN rail_participants.metadata IS 'Free-form attributes';
COMMENT ON COLUMN rail_participants.created_at IS 'When the row was created';
COMMENT ON COLUMN rail_participants.deleted_at IS 'When the row was soft deleted; null while active';
