-- 0099_national_registry_simulation.sql
-- NPRS identity records, match and death-signal events, proof-of-life checks, geography and census reference (target domains 44, 45, 46). Simulation only, synthetic only, template hashes only; no claim of integration with any official register (DEC-17, sign-off questions 7 to 10).
-- Generated from db/target/schema.sql (approved under DEC-17). Keys are VARCHAR(36) like the current schema; they become UUID in phase M4 together with every other key.
-- Rollback: DROP TABLE the tables created here in reverse order (they are empty and unused until M3 or later) and DELETE the type_definition rows added.

CREATE TABLE nprs_identity_records (
    id                  VARCHAR(36) PRIMARY KEY,
    org_id              VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    synthetic_party_id  VARCHAR(36) NOT NULL,
    national_id_hash    CHAR(64) NOT NULL,
    status              VARCHAR(50) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_nprs_identity_records_hash ON nprs_identity_records (org_id, national_id_hash) WHERE deleted_at IS NULL;

CREATE TABLE nprs_identity_record_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id VARCHAR(36) NOT NULL REFERENCES nprs_identity_records (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_nprs_identity_record_status_log_r ON nprs_identity_record_status_log (org_id, nprs_identity_record_id, changed_at);

CREATE TABLE nprs_death_signal_events (
    id                       VARCHAR(36) PRIMARY KEY,
    org_id                   VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id  VARCHAR(36) NOT NULL REFERENCES nprs_identity_records (id),
    signalled_at             TIMESTAMPTZ NOT NULL,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_nprs_death_signal_events_r ON nprs_death_signal_events (org_id, nprs_identity_record_id);

CREATE TABLE nprs_match_events (
    id                      VARCHAR(36) PRIMARY KEY,
    org_id                  VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id VARCHAR(36) NOT NULL REFERENCES nprs_identity_records (id),
    id_verification_request_id VARCHAR(36) REFERENCES id_verification_requests (id),
    result_code             VARCHAR(64) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_nprs_match_events_r ON nprs_match_events (org_id, nprs_identity_record_id, created_at);

CREATE TABLE proof_of_life_checks (
    id                      VARCHAR(36) PRIMARY KEY,
    org_id                  VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    nprs_identity_record_id VARCHAR(36) NOT NULL REFERENCES nprs_identity_records (id),
    method_code             VARCHAR(64) NOT NULL,
    template_hash           CHAR(64) NOT NULL,
    status                  VARCHAR(50) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_proof_of_life_checks_r ON proof_of_life_checks (org_id, nprs_identity_record_id) WHERE deleted_at IS NULL;

CREATE TABLE proof_of_life_check_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    proof_of_life_check_id VARCHAR(36) NOT NULL REFERENCES proof_of_life_checks (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_proof_of_life_check_status_log_c ON proof_of_life_check_status_log (org_id, proof_of_life_check_id, changed_at);

CREATE TABLE geo_units (
    id                VARCHAR(36) PRIMARY KEY,
    org_id            VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    unit_type_code    VARCHAR(64) NOT NULL,
    code              VARCHAR(64) NOT NULL,
    name              VARCHAR(255) NOT NULL,
    parent_id         VARCHAR(36) REFERENCES geo_units (id),
    census_year       INTEGER,
    population        INTEGER,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_geo_units_code ON geo_units (org_id, unit_type_code, code) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:nprs_identity_state:NOT_REQUIRED')::uuid, 'nprs_identity_state', 'NOT_REQUIRED', 'Not required', 1, true, '{}'::jsonb),
    (md5('m1:nprs_identity_state:PENDING')::uuid, 'nprs_identity_state', 'PENDING', 'Pending', 2, true, '{}'::jsonb),
    (md5('m1:nprs_identity_state:MATCHED')::uuid, 'nprs_identity_state', 'MATCHED', 'Matched', 3, true, '{}'::jsonb),
    (md5('m1:nprs_identity_state:FAILED')::uuid, 'nprs_identity_state', 'FAILED', 'Failed', 4, true, '{}'::jsonb),
    (md5('m1:nprs_identity_state:STALE')::uuid, 'nprs_identity_state', 'STALE', 'Stale', 5, true, '{}'::jsonb),
    (md5('m1:nprs_identity_state:DECEASED')::uuid, 'nprs_identity_state', 'DECEASED', 'Deceased', 6, true, '{}'::jsonb),
    (md5('m1:nprs_identity_state:DISPUTED')::uuid, 'nprs_identity_state', 'DISPUTED', 'Disputed', 7, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:proof_of_life_status:PENDING')::uuid, 'proof_of_life_status', 'PENDING', 'Pending', 1, true, '{}'::jsonb),
    (md5('m1:proof_of_life_status:PASSED')::uuid, 'proof_of_life_status', 'PASSED', 'Passed', 2, true, '{}'::jsonb),
    (md5('m1:proof_of_life_status:FAILED')::uuid, 'proof_of_life_status', 'FAILED', 'Failed', 3, true, '{}'::jsonb),
    (md5('m1:proof_of_life_status:EXPIRED')::uuid, 'proof_of_life_status', 'EXPIRED', 'Expired', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:geo_unit_type:REGION')::uuid, 'geo_unit_type', 'REGION', 'Region', 1, true, '{}'::jsonb),
    (md5('m1:geo_unit_type:CONSTITUENCY')::uuid, 'geo_unit_type', 'CONSTITUENCY', 'Constituency', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

COMMENT ON TABLE nprs_identity_records IS 'domain: 45 NPRS simulation; class: internal; stateful: yes';
COMMENT ON COLUMN nprs_identity_records.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN nprs_identity_records.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN nprs_identity_records.synthetic_party_id IS 'Reference to synthetic party';
COMMENT ON COLUMN nprs_identity_records.national_id_hash IS 'Hash of national id; the value itself is not stored';
COMMENT ON COLUMN nprs_identity_records.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN nprs_identity_records.created_at IS 'When the row was created';
COMMENT ON COLUMN nprs_identity_records.updated_at IS 'When the row last changed';
COMMENT ON COLUMN nprs_identity_records.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE nprs_identity_record_status_log IS 'domain: 45 NPRS simulation; class: audit; stateful: event';
COMMENT ON COLUMN nprs_identity_record_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN nprs_identity_record_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN nprs_identity_record_status_log.nprs_identity_record_id IS 'Reference to nprs identity record';
COMMENT ON COLUMN nprs_identity_record_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN nprs_identity_record_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN nprs_identity_record_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN nprs_identity_record_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN nprs_identity_record_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE nprs_death_signal_events IS 'domain: 45 NPRS simulation; class: internal; stateful: event';
COMMENT ON COLUMN nprs_death_signal_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN nprs_death_signal_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN nprs_death_signal_events.nprs_identity_record_id IS 'Reference to nprs identity record';
COMMENT ON COLUMN nprs_death_signal_events.signalled_at IS 'Time: signalled';
COMMENT ON COLUMN nprs_death_signal_events.created_at IS 'When the row was created';
COMMENT ON TABLE nprs_match_events IS 'domain: 45 NPRS simulation; class: internal; stateful: event';
COMMENT ON COLUMN nprs_match_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN nprs_match_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN nprs_match_events.nprs_identity_record_id IS 'Reference to nprs identity record';
COMMENT ON COLUMN nprs_match_events.id_verification_request_id IS 'Reference to id verification request';
COMMENT ON COLUMN nprs_match_events.result_code IS 'Code from the type_definition domain for result';
COMMENT ON COLUMN nprs_match_events.created_at IS 'When the row was created';
COMMENT ON TABLE proof_of_life_checks IS 'domain: 44 Proof-of-life simulation; class: internal; stateful: yes';
COMMENT ON COLUMN proof_of_life_checks.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN proof_of_life_checks.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN proof_of_life_checks.nprs_identity_record_id IS 'Reference to nprs identity record';
COMMENT ON COLUMN proof_of_life_checks.method_code IS 'Code from the type_definition domain for method';
COMMENT ON COLUMN proof_of_life_checks.template_hash IS 'Hash of template; the value itself is not stored';
COMMENT ON COLUMN proof_of_life_checks.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN proof_of_life_checks.created_at IS 'When the row was created';
COMMENT ON COLUMN proof_of_life_checks.updated_at IS 'When the row last changed';
COMMENT ON COLUMN proof_of_life_checks.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE proof_of_life_check_status_log IS 'domain: 44 Proof-of-life simulation; class: audit; stateful: event';
COMMENT ON COLUMN proof_of_life_check_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN proof_of_life_check_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN proof_of_life_check_status_log.proof_of_life_check_id IS 'Reference to proof of life check';
COMMENT ON COLUMN proof_of_life_check_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN proof_of_life_check_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN proof_of_life_check_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN proof_of_life_check_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN proof_of_life_check_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE geo_units IS 'domain: 46 NSA geography and census; class: internal; stateful: no';
COMMENT ON COLUMN geo_units.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN geo_units.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN geo_units.unit_type_code IS 'Code from the type_definition domain for unit type';
COMMENT ON COLUMN geo_units.code IS 'Code';
COMMENT ON COLUMN geo_units.name IS 'Name';
COMMENT ON COLUMN geo_units.parent_id IS 'Reference to parent';
COMMENT ON COLUMN geo_units.census_year IS 'Census year';
COMMENT ON COLUMN geo_units.population IS 'Population';
COMMENT ON COLUMN geo_units.created_at IS 'When the row was created';
COMMENT ON COLUMN geo_units.updated_at IS 'When the row last changed';
COMMENT ON COLUMN geo_units.deleted_at IS 'When the row was soft deleted; null while active';
