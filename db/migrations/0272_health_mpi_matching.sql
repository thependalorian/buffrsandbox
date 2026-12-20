-- Synthetic Master Patient Index matching and merge history (health-data-service).
-- Sandbox only: invented patients, invented match candidates, invented merges. No real MPI, no real patient data.
-- Owned by health-data-service. Legal basis: HEALTH_DATA_SIMULATION (Electronic Transactions Act 4 of 2019).
-- Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_match_ or health_merge_.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0272:health_match_type:DETERMINISTIC')::uuid, 'health_match_type', 'DETERMINISTIC', 'Deterministic match (exact identifiers or demographics)', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_match_type:PROBABILISTIC')::uuid, 'health_match_type', 'PROBABILISTIC', 'Probabilistic match (scored features)', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_match_status:PENDING')::uuid, 'health_match_status', 'PENDING', 'Pending manual review', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_match_status:CONFIRMED')::uuid, 'health_match_status', 'CONFIRMED', 'Confirmed match', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_match_status:REJECTED')::uuid, 'health_match_status', 'REJECTED', 'Rejected (not the same person)', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_match_status:MERGED')::uuid, 'health_match_status', 'MERGED', 'Merged into a single patient', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_merge_status:ACTIVE')::uuid, 'health_merge_status', 'ACTIVE', 'Merge active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0272:health_merge_status:UNMERGED')::uuid, 'health_merge_status', 'UNMERGED', 'Merge reversed (unmerged)', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_patient_matches (
    id                   UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    patient_a_id         UUID NOT NULL REFERENCES health_patients (id),
    patient_b_id         UUID NOT NULL REFERENCES health_patients (id),
    match_type_code      VARCHAR(32) NOT NULL,
    score                NUMERIC(5,2) NOT NULL,
    features             JSONB NOT NULL DEFAULT '{}'::jsonb,
    status_code          VARCHAR(32) NOT NULL,
    reviewer_user_id     UUID REFERENCES users (id),
    reviewed_at          TIMESTAMPTZ,
    reason               TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at           TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_patient_matches_pair ON health_patient_matches (org_id, patient_a_id, patient_b_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_patient_matches_org_status ON health_patient_matches (org_id, status_code, created_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_patient_matches_org_patient ON health_patient_matches (org_id, patient_a_id) WHERE deleted_at IS NULL;

CREATE TABLE health_patient_match_status_log (
    status_log_id        UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    health_patient_match_id UUID NOT NULL REFERENCES health_patient_matches (id),
    old_status           VARCHAR(50),
    new_status           VARCHAR(50) NOT NULL,
    reason               TEXT,
    changed_by_user_id   UUID REFERENCES users (id),
    changed_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_patient_match_status_log_org_parent ON health_patient_match_status_log (org_id, health_patient_match_id, changed_at);

CREATE TABLE health_patient_merges (
    id                   UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    survivor_id          UUID NOT NULL REFERENCES health_patients (id),
    merged_id            UUID NOT NULL REFERENCES health_patients (id),
    status_code          VARCHAR(32) NOT NULL,
    reason               TEXT,
    merged_by_user_id    UUID REFERENCES users (id),
    merged_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    unmerged_by_user_id  UUID REFERENCES users (id),
    unmerged_at          TIMESTAMPTZ,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at           TIMESTAMPTZ
);
CREATE INDEX idx_health_patient_merges_org_survivor ON health_patient_merges (org_id, survivor_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_health_patient_merges_org_merged ON health_patient_merges (org_id, merged_id) WHERE deleted_at IS NULL;

CREATE TABLE health_patient_merge_status_log (
    status_log_id        UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    health_patient_merge_id UUID NOT NULL REFERENCES health_patient_merges (id),
    old_status           VARCHAR(50),
    new_status           VARCHAR(50) NOT NULL,
    reason               TEXT,
    changed_by_user_id   UUID REFERENCES users (id),
    changed_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_patient_merge_status_log_org_parent ON health_patient_merge_status_log (org_id, health_patient_merge_id, changed_at);