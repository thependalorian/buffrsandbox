-- Framework register: the version register, adoption register and change control the national framework (section 1.2) gives the custodian.
-- The custodian holds the text and the registers. It admits, assigns, caps, suspends or exits no firm, grants no licence, and sees no application
-- (sections 1.2 and 6.1). Brand-agnostic rule: a change that names a product, vendor or operator is refused (configuration domain framework_forbidden_term).
-- The Ministry's exact name is not confirmed, so the custodian organisation carries a generic label with name_confirmed false (DEC-22).
-- Rollback: drop the tables created here in reverse order and delete the rows added by domain.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('979fc337-3b40-5679-9c60-ae4bbb52c9ce', 'organization_type', 'CUSTODIAN', 'Framework custodian', 7, true, '{"source":"national sandbox framework, section 1.2"}'::jsonb),
    ('06686348-556a-5ada-81a7-b6831c54a349', 'user_role', 'CUSTODIAN_OFFICER', 'Custodian officer', 7, true, '{"source":"national sandbox framework, section 1.2"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator, metadata) VALUES
    ('a0000000-0000-4000-8000-000000000024', 'Ministry responsible for information and communication technology', 'ministry-ict', 'CUSTODIAN', 'ACTIVE', false,
     '{"custodian":true,"name_confirmed":false}'::jsonb)
ON CONFLICT (org_id) DO NOTHING;
INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason, changed_at) VALUES
    ('a0000000-0000-4000-8000-000000000124', 'a0000000-0000-4000-8000-000000000024', NULL, 'ACTIVE', 'seeded_custodian', now())
ON CONFLICT (status_log_id) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('2eabf934-7f65-543c-88f3-d3a296d62652', 'framework_version_status', 'DRAFT', 'Draft', 1, true, '{"next":["PUBLISHED","SUPERSEDED"],"source":"national sandbox framework, section 1.2"}'::jsonb),
    ('f7842970-dc03-5691-8237-9583bdd673f0', 'framework_version_status', 'PUBLISHED', 'Published by the custodian', 2, true, '{"next":["SUPERSEDED"],"source":"national sandbox framework, section 1.2"}'::jsonb),
    ('24533148-d4b0-5278-9f68-eeeae2ef495a', 'framework_version_status', 'SUPERSEDED', 'Superseded', 3, true, '{"next":[],"source":"national sandbox framework, section 1.2"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('45d15225-a397-59ef-8bb5-2fcf729d9325', 'framework_adoption_status', 'ADOPTED', 'Adopted', 1, true, '{"next":["AMENDED","WITHDRAWN"],"source":"national sandbox framework, section 1.2"}'::jsonb),
    ('c9836683-f088-5c5d-945a-c80230d687d2', 'framework_adoption_status', 'AMENDED', 'Adopted with amendments', 2, true, '{"next":["AMENDED","WITHDRAWN"],"source":"national sandbox framework, section 1.2"}'::jsonb),
    ('baadaeae-6f08-5174-a0cb-d34a092e0e04', 'framework_adoption_status', 'WITHDRAWN', 'Withdrawn', 3, true, '{"next":[],"source":"national sandbox framework, section 1.2"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('ebd6aa1b-82c6-53fc-93a1-2a93bf522dec', 'framework_change_status', 'PROPOSED', 'Proposed in writing', 1, true, '{"next":["UNDER_REVIEW","REFUSED","WITHDRAWN"],"source":"national sandbox framework, section 1.2 (change control)"}'::jsonb),
    ('1c48e96b-c5a8-5317-bd4f-1b61ccd81320', 'framework_change_status', 'UNDER_REVIEW', 'Under review by every supervisor it touches', 2, true, '{"next":["APPROVED","REFUSED","WITHDRAWN"],"source":"national sandbox framework, section 1.2 (change control)"}'::jsonb),
    ('0def405d-c73b-5111-842a-6450b51c0ed0', 'framework_change_status', 'APPROVED', 'Approved by the custodian, dated', 3, true, '{"next":[],"source":"national sandbox framework, section 1.2 (change control)"}'::jsonb),
    ('db60d55e-8383-5206-8cd8-9d4b5d366b9b', 'framework_change_status', 'REFUSED', 'Refused', 4, true, '{"next":[],"source":"national sandbox framework, section 1.2 (change control)"}'::jsonb),
    ('fba8a7bd-141e-587b-b5ee-6232b46d0f7d', 'framework_change_status', 'WITHDRAWN', 'Withdrawn', 5, true, '{"next":[],"source":"national sandbox framework, section 1.2 (change control)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('6d097c09-16ed-5a2c-8fba-93eb22122546', 'framework_review_decision', 'SUPPORT', 'Supports the change', 1, true, '{"source":"national sandbox framework, section 1.2"}'::jsonb),
    ('53ebf1a5-0192-53b6-9eb5-c39272f166ab', 'framework_review_decision', 'OBJECT', 'Objects to the change', 2, true, '{"source":"national sandbox framework, section 1.2"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('ccc8a0eb-0414-5a16-af0d-419f3032ca08', 'framework_forbidden_term', 'BUFFR', 'Buffr', 1, true, '{"rule":"brand-agnostic","source":"national sandbox framework, section 1.2 (the framework names no product, vendor or operator)"}'::jsonb),
    ('14555e65-5f8e-5a55-8bc0-3d5a51238883', 'framework_forbidden_term', 'BUFFR_SANDBOX', 'Buffr Sandbox', 2, true, '{"rule":"brand-agnostic","source":"national sandbox framework, section 1.2 (the framework names no product, vendor or operator)"}'::jsonb),
    ('d08a92b5-66fb-5f51-bd4d-27324cbf3ab0', 'framework_forbidden_term', 'REGLENS', 'RegLens', 3, true, '{"rule":"brand-agnostic","source":"national sandbox framework, section 1.2 (the framework names no product, vendor or operator)"}'::jsonb),
    ('75d604d9-004b-5acd-a27e-b55e0cc05d8b', 'framework_forbidden_term', 'NAYAONE', 'NayaOne', 4, true, '{"rule":"brand-agnostic","source":"national sandbox framework, section 1.2 (the framework names no product, vendor or operator)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE framework_versions (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    version_number  INTEGER NOT NULL,
    issued_on       DATE NOT NULL,
    summary         TEXT NOT NULL,
    document_ref    VARCHAR(255) NOT NULL,
    document_sha256 CHAR(64),
    status          VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_framework_versions_org_number ON framework_versions (org_id, version_number) WHERE deleted_at IS NULL;

CREATE TABLE framework_version_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    framework_version_id      UUID NOT NULL REFERENCES framework_versions (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_framework_version_status_log_org_parent ON framework_version_status_log (org_id, framework_version_id, changed_at);

CREATE TABLE framework_adoptions (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    framework_version_id UUID NOT NULL REFERENCES framework_versions (id),
    regulator_code      VARCHAR(64) NOT NULL,
    sections_adopted    JSONB NOT NULL,
    amendments          TEXT,
    adopted_on          DATE NOT NULL,
    status              VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_framework_adoptions_org_version_regulator ON framework_adoptions (org_id, framework_version_id, regulator_code) WHERE deleted_at IS NULL;

CREATE TABLE framework_adoption_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    framework_adoption_id      UUID NOT NULL REFERENCES framework_adoptions (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_framework_adoption_status_log_org_parent ON framework_adoption_status_log (org_id, framework_adoption_id, changed_at);

CREATE TABLE framework_change_requests (
    id                       UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    proposed_by_regulator_code VARCHAR(64) NOT NULL,
    title                    VARCHAR(255) NOT NULL,
    description              TEXT NOT NULL,
    target_version_id        UUID REFERENCES framework_versions (id),
    brand_check_passed       BOOLEAN NOT NULL,
    status                   VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_framework_change_requests_org_status ON framework_change_requests (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE framework_change_request_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    framework_change_request_id      UUID NOT NULL REFERENCES framework_change_requests (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_framework_change_request_status_log_org_parent ON framework_change_request_status_log (org_id, framework_change_request_id, changed_at);

CREATE TABLE framework_change_review_events (
    id                          UUID PRIMARY KEY,
    org_id                      UUID NOT NULL REFERENCES organizations (org_id),
    framework_change_request_id UUID NOT NULL REFERENCES framework_change_requests (id),
    regulator_code              VARCHAR(64) NOT NULL,
    decision_code               VARCHAR(64) NOT NULL,
    instrument_ref              VARCHAR(255) NOT NULL,
    reason                      TEXT NOT NULL,
    decided_by_user_id          UUID NOT NULL REFERENCES users (id),
    mfa_verified_at             TIMESTAMPTZ NOT NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_framework_change_review_events_org_request ON framework_change_review_events (org_id, framework_change_request_id, created_at);

INSERT INTO framework_versions (id, org_id, version_number, issued_on, summary, document_ref, document_sha256, status) VALUES
    ('56ea814d-86ba-5697-8ef5-07014542a838', 'a0000000-0000-4000-8000-000000000024', 1, '2026-10-13', 'First draft for the three supervisors.', 'reglens/reglens/docs/national-sandbox-framework.md', NULL, 'SUPERSEDED'),
    ('6c199859-a29d-5058-b467-d4719c9872c0', 'a0000000-0000-4000-8000-000000000024', 2, '2026-10-16', 'Custody by the Ministry (section 1.2). A working communications process replaces the wait for a CRAN policy (sections 7.3 and 7.6). NAMFISA crowdfunding and peer-to-peer lending cohort, levies, Financial Intelligence Act regulation clocks, Payment System Notice 2 limits and the QR standard version 5.0 added to the baseline. Decisions recorded as events with named person, instrument, reason and fresh authentication. Evidence counts refreshed.', 'reglens/reglens/docs/national-sandbox-framework.md', '05300f10e33ed1025151ef56d713de52bb6f3a229d8e347e3f8eee1ba11aa315', 'DRAFT')
ON CONFLICT (id) DO NOTHING;
INSERT INTO framework_version_status_log (status_log_id, org_id, framework_version_id, old_status, new_status, reason, changed_at) VALUES
    ('9b00da46-a7c5-5b67-b17d-a9985ba8bc7e', 'a0000000-0000-4000-8000-000000000024', '56ea814d-86ba-5697-8ef5-07014542a838', NULL, 'SUPERSEDED', 'seeded_from_framework_section_19_4', now()),
    ('ce379f12-f741-50ad-acc1-07dc24ea1b90', 'a0000000-0000-4000-8000-000000000024', '6c199859-a29d-5058-b467-d4719c9872c0', NULL, 'DRAFT', 'seeded_from_framework_section_19_4', now())
ON CONFLICT (status_log_id) DO NOTHING;
