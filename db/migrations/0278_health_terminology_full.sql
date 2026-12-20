-- Synthetic health terminology value sets and concept maps (health-data-service). Invented data only.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_value_set/health_concept_map.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0278:health_value_set_status:ACTIVE')::uuid, 'health_value_set_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0278:health_value_set_status:DRAFT')::uuid, 'health_value_set_status', 'DRAFT', 'Draft', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0278:health_concept_map_status:ACTIVE')::uuid, 'health_concept_map_status', 'ACTIVE', 'Active', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_value_sets (
    id             UUID PRIMARY KEY,
    org_id         UUID NOT NULL REFERENCES organizations (org_id),
    code           VARCHAR(64) NOT NULL,
    name           VARCHAR(200) NOT NULL,
    code_system_id UUID REFERENCES health_code_systems (id),
    status_code    VARCHAR(64) NOT NULL DEFAULT 'DRAFT',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_value_sets_org_code ON health_value_sets (org_id, code) WHERE deleted_at IS NULL;

CREATE TABLE health_value_set_status_log (
    status_log_id       UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    health_value_set_id UUID NOT NULL REFERENCES health_value_sets (id),
    old_status          VARCHAR(64),
    new_status          VARCHAR(64) NOT NULL,
    reason              TEXT,
    changed_by_user_id  UUID REFERENCES users (id),
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_value_set_status_log_org_parent ON health_value_set_status_log (org_id, health_value_set_id, changed_at);

CREATE TABLE health_concept_maps (
    id               UUID PRIMARY KEY,
    org_id           UUID NOT NULL REFERENCES organizations (org_id),
    code             VARCHAR(64) NOT NULL,
    name             VARCHAR(200) NOT NULL,
    source_system_id UUID REFERENCES health_code_systems (id),
    target_system_id UUID REFERENCES health_code_systems (id),
    status_code      VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_health_concept_maps_org_code ON health_concept_maps (org_id, code) WHERE deleted_at IS NULL;

CREATE TABLE health_concept_map_entries (
    id                UUID PRIMARY KEY,
    org_id            UUID NOT NULL REFERENCES organizations (org_id),
    concept_map_id    UUID NOT NULL REFERENCES health_concept_maps (id),
    source_code       VARCHAR(64) NOT NULL,
    target_code       VARCHAR(64) NOT NULL,
    equivalence       VARCHAR(40) NOT NULL DEFAULT 'equivalent',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_health_concept_map_entries_org_map ON health_concept_map_entries (org_id, concept_map_id);