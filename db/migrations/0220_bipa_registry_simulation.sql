-- BIPA company registry simulation (owner approval 2026-11-10, DEC-29). A synthetic register of INVENTED companies so a bank, payment firm or other innovator
-- rehearses know-your-business (KYB) onboarding the way nprs-simulator-service lets it rehearse identity checks. Sandbox only: no live BIPA connection, no real
-- company data. The registration-number format and the field list are a sandbox draft, unconfirmed against BIPA guidance. Owned by bipa-simulator-service.
-- Every fixed list is a type_definition row. Rollback: drop the four tables in reverse order and delete the rows whose domain starts with bipa_.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0220:bipa_entity_type:PRIVATE_COMPANY')::uuid, 'bipa_entity_type', 'PRIVATE_COMPANY', 'Private company', 1, true, '{"sandbox_draft":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_entity_type:PUBLIC_COMPANY')::uuid, 'bipa_entity_type', 'PUBLIC_COMPANY', 'Public company', 2, true, '{"sandbox_draft":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_entity_type:CLOSE_CORPORATION')::uuid, 'bipa_entity_type', 'CLOSE_CORPORATION', 'Close corporation', 3, true, '{"sandbox_draft":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_entity_type:SOLE_PROPRIETOR_TRADE_NAME')::uuid, 'bipa_entity_type', 'SOLE_PROPRIETOR_TRADE_NAME', 'Sole proprietor trading under a registered name', 4, true, '{"sandbox_draft":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_entity_status:IN_BUSINESS')::uuid, 'bipa_entity_status', 'IN_BUSINESS', 'In business', 1, true, '{"good_standing":true,"next":["IN_LIQUIDATION","DEREGISTERED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_entity_status:IN_LIQUIDATION')::uuid, 'bipa_entity_status', 'IN_LIQUIDATION', 'In liquidation', 2, true, '{"good_standing":false,"next":["DEREGISTERED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_entity_status:DEREGISTERED')::uuid, 'bipa_entity_status', 'DEREGISTERED', 'Deregistered', 3, true, '{"good_standing":false,"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_annual_return_status:FILED')::uuid, 'bipa_annual_return_status', 'FILED', 'Annual return filed', 1, true, '{"good_standing":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_annual_return_status:DUE')::uuid, 'bipa_annual_return_status', 'DUE', 'Annual return due, not yet late', 2, true, '{"good_standing":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_annual_return_status:OVERDUE')::uuid, 'bipa_annual_return_status', 'OVERDUE', 'Annual return overdue', 3, true, '{"good_standing":false,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0220:bipa_member_role:DIRECTOR')::uuid, 'bipa_member_role', 'DIRECTOR', 'Director', 1, true, '{"sandbox_draft":true}'::jsonb),
    (md5('0220:bipa_member_role:SHAREHOLDER')::uuid, 'bipa_member_role', 'SHAREHOLDER', 'Shareholder', 2, true, '{"sandbox_draft":true}'::jsonb),
    (md5('0220:bipa_member_role:MEMBER_OWNER')::uuid, 'bipa_member_role', 'MEMBER_OWNER', 'Member of a close corporation', 3, true, '{"sandbox_draft":true}'::jsonb),
    (md5('0220:bipa_member_role:PROPRIETOR')::uuid, 'bipa_member_role', 'PROPRIETOR', 'Proprietor', 4, true, '{"sandbox_draft":true}'::jsonb),
    (md5('0220:bipa_check_result:MATCH')::uuid, 'bipa_check_result', 'MATCH', 'Registration found, name agrees, in good standing', 1, true, '{}'::jsonb),
    (md5('0220:bipa_check_result:NAME_MISMATCH')::uuid, 'bipa_check_result', 'NAME_MISMATCH', 'Registration found but the claimed name differs', 2, true, '{}'::jsonb),
    (md5('0220:bipa_check_result:NOT_FOUND')::uuid, 'bipa_check_result', 'NOT_FOUND', 'No such registration number in the synthetic register', 3, true, '{}'::jsonb),
    (md5('0220:bipa_check_result:NOT_IN_GOOD_STANDING')::uuid, 'bipa_check_result', 'NOT_IN_GOOD_STANDING', 'Registration and name agree but the entity is not in good standing', 4, true, '{}'::jsonb),
    (md5('0220:bipa_check_reason:NO_SUCH_REGISTRATION')::uuid, 'bipa_check_reason', 'NO_SUCH_REGISTRATION', 'No registration with this number', 1, true, '{}'::jsonb),
    (md5('0220:bipa_check_reason:NAME_DIFFERS')::uuid, 'bipa_check_reason', 'NAME_DIFFERS', 'The claimed name differs from the registered name', 2, true, '{}'::jsonb),
    (md5('0220:bipa_check_reason:STATUS_NOT_IN_BUSINESS')::uuid, 'bipa_check_reason', 'STATUS_NOT_IN_BUSINESS', 'The entity is in liquidation or deregistered', 3, true, '{}'::jsonb),
    (md5('0220:bipa_check_reason:ANNUAL_RETURN_OVERDUE')::uuid, 'bipa_check_reason', 'ANNUAL_RETURN_OVERDUE', 'The annual return is overdue', 4, true, '{}'::jsonb),
    (md5('0220:bipa_policy:NAME_MATCH_IGNORED_WORDS')::uuid, 'bipa_policy', 'NAME_MATCH_IGNORED_WORDS', 'Legal-form words ignored when a claimed name is compared with the registered name', 1, true, '{"value":["pty","ltd","limited","proprietary","cc","t/a"],"simulation":true,"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- Legal basis (Electronic Transactions Act 4 of 2019): every service is registered. One line per row; scripts/legal-basis-guard.mjs reads it.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0220:electronic_transaction_basis:BIPA_REGISTRY_SIMULATION')::uuid, 'electronic_transaction_basis', 'BIPA_REGISTRY_SIMULATION', 'Synthetic company registry and know-your-business checks', 20, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Business and Intellectual Property Authority Act (text not on file)","Companies Act 28 of 2004 and Close Corporations Act 26 of 1988 (texts not on file)"],"services":["bipa-simulator-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of a company register with invented companies. Nothing connects to BIPA. The registration-number format and the register field list are a sandbox draft, unconfirmed against BIPA guidance.","basis_evidence":"Every state change writes audit evidence through recordAuditEvent (guard:legal-basis): origin and actor, organisation, time, resource and payload, in a hash-chained trail, meeting section 21(1)(a), section 24(1)(c) and section 25(3)."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE bipa_entities (
    id                        UUID PRIMARY KEY,
    org_id                    UUID NOT NULL REFERENCES organizations (org_id),
    registration_number       VARCHAR(40) NOT NULL,
    name                      VARCHAR(255) NOT NULL,
    entity_type_code          VARCHAR(64) NOT NULL,
    status                    VARCHAR(50) NOT NULL,
    registered_on             DATE NOT NULL,
    registered_address        TEXT NOT NULL,
    annual_return_status_code VARCHAR(64) NOT NULL,
    sandbox_format_note       VARCHAR(255) NOT NULL DEFAULT 'Sandbox draft, unconfirmed against BIPA guidance',
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at                TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_bipa_entities_org_registration ON bipa_entities (org_id, registration_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_bipa_entities_org_status_type ON bipa_entities (org_id, status, entity_type_code) WHERE deleted_at IS NULL;
CREATE INDEX idx_bipa_entities_org_name ON bipa_entities (org_id, lower(name)) WHERE deleted_at IS NULL;

CREATE TABLE bipa_entity_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    bipa_entity_id     UUID NOT NULL REFERENCES bipa_entities (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_bipa_entity_status_log_org_parent ON bipa_entity_status_log (org_id, bipa_entity_id, changed_at);

CREATE TABLE bipa_entity_members (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    bipa_entity_id UUID NOT NULL REFERENCES bipa_entities (id),
    person_name    VARCHAR(255) NOT NULL,
    role_code      VARCHAR(64) NOT NULL,
    share_percent  NUMERIC(15,4),
    is_pep_flag    BOOLEAN NOT NULL DEFAULT false,
    appointed_on   DATE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);
CREATE INDEX idx_bipa_entity_members_org_entity ON bipa_entity_members (org_id, bipa_entity_id) WHERE deleted_at IS NULL;

CREATE TABLE bipa_lookup_log (
    id                           UUID PRIMARY KEY,
    org_id                       UUID NOT NULL REFERENCES organizations (org_id),
    bipa_entity_id               UUID REFERENCES bipa_entities (id),
    requested_registration_number VARCHAR(64) NOT NULL,
    claimed_name                 VARCHAR(255),
    result_code                  VARCHAR(64) NOT NULL,
    reasons                      JSONB NOT NULL DEFAULT '[]'::jsonb,
    requested_by_user_id         UUID REFERENCES users (id),
    created_at                   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_bipa_lookup_log_org_created ON bipa_lookup_log (org_id, created_at);
