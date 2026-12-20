-- Group assurance (G-109). Synthetic simulation only.
-- Covers group life, group income protection, credit assurance, group funeral, retirement funds.
-- Owned by health-data-service (group assurance surface). Rollback: drop tables in reverse order.

CREATE TABLE group_assurance_schemes (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    scheme_ref          VARCHAR(40) NOT NULL,
    name                VARCHAR(255) NOT NULL,
    group_type_code     VARCHAR(64) NOT NULL,
    employer_ref        VARCHAR(80),
    retirement_fund_id  UUID REFERENCES retirement_funds (id),
    currency_code       CHAR(3) NOT NULL,
    status              VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id  UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_group_assurance_schemes_org_ref ON group_assurance_schemes (org_id, scheme_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_group_assurance_schemes_org_status ON group_assurance_schemes (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE group_assurance_scheme_status_log (
    status_log_id          UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    group_assurance_scheme_id UUID NOT NULL REFERENCES group_assurance_schemes (id),
    old_status             VARCHAR(50),
    new_status             VARCHAR(50) NOT NULL,
    reason                 TEXT,
    changed_by_user_id     UUID REFERENCES users (id),
    changed_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_group_assurance_scheme_status_log_org_parent ON group_assurance_scheme_status_log (org_id, group_assurance_scheme_id, changed_at);

CREATE TABLE group_assurance_members (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    group_assurance_scheme_id UUID NOT NULL REFERENCES group_assurance_schemes (id),
    member_ref              VARCHAR(80) NOT NULL,
    cover_amount            NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code           CHAR(3) NOT NULL,
    status                  VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id      UUID REFERENCES users (id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_group_assurance_members_org_scheme_member ON group_assurance_members (org_id, group_assurance_scheme_id, member_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_group_assurance_members_org_scheme ON group_assurance_members (org_id, group_assurance_scheme_id) WHERE deleted_at IS NULL;

CREATE TABLE group_assurance_member_status_log (
    status_log_id            UUID PRIMARY KEY,
    org_id                   UUID NOT NULL REFERENCES organizations (org_id),
    group_assurance_member_id UUID NOT NULL REFERENCES group_assurance_members (id),
    old_status               VARCHAR(50),
    new_status               VARCHAR(50) NOT NULL,
    reason                   TEXT,
    changed_by_user_id       UUID REFERENCES users (id),
    changed_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_group_assurance_member_status_log_org_parent ON group_assurance_member_status_log (org_id, group_assurance_member_id, changed_at);