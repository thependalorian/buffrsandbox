-- Synthetic health referrals and appointments (health-data-service). Invented data only.
-- Owned by health-data-service. Rollback: drop the tables in reverse order and delete the type_definition rows whose domain starts with health_referral/health_appointment.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0275:health_referral_status:CREATED')::uuid, 'health_referral_status', 'CREATED', 'Created', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_referral_status:ACCEPTED')::uuid, 'health_referral_status', 'ACCEPTED', 'Accepted', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_referral_status:REJECTED')::uuid, 'health_referral_status', 'REJECTED', 'Rejected', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_referral_status:COMPLETED')::uuid, 'health_referral_status', 'COMPLETED', 'Completed', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_appointment_status:BOOKED')::uuid, 'health_appointment_status', 'BOOKED', 'Booked', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_appointment_status:RESCHEDULED')::uuid, 'health_appointment_status', 'RESCHEDULED', 'Rescheduled', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_appointment_status:CANCELLED')::uuid, 'health_appointment_status', 'CANCELLED', 'Cancelled', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_appointment_status:ATTENDED')::uuid, 'health_appointment_status', 'ATTENDED', 'Attended', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    (md5('0275:health_appointment_status:NO_SHOW')::uuid, 'health_appointment_status', 'NO_SHOW', 'No show', 5, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE health_referrals (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    from_practitioner  VARCHAR(64) NOT NULL,
    to_practitioner    VARCHAR(64) NOT NULL,
    reason             TEXT NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'CREATED',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_referrals_org_patient ON health_referrals (org_id, patient_id, created_at) WHERE deleted_at IS NULL;

CREATE TABLE health_referral_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    health_referral_id UUID NOT NULL REFERENCES health_referrals (id),
    old_status         VARCHAR(64),
    new_status         VARCHAR(64) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_referral_status_log_org_parent ON health_referral_status_log (org_id, health_referral_id, changed_at);

CREATE TABLE health_appointments (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    patient_id         UUID NOT NULL REFERENCES health_patients (id),
    practitioner_code  VARCHAR(64) NOT NULL,
    facility_code      VARCHAR(64) NOT NULL,
    scheduled_at       TIMESTAMPTZ NOT NULL,
    status_code        VARCHAR(64) NOT NULL DEFAULT 'BOOKED',
    notes              TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at         TIMESTAMPTZ
);
CREATE INDEX idx_health_appointments_org_patient ON health_appointments (org_id, patient_id, scheduled_at) WHERE deleted_at IS NULL;

CREATE TABLE health_appointment_status_log (
    status_log_id        UUID PRIMARY KEY,
    org_id               UUID NOT NULL REFERENCES organizations (org_id),
    health_appointment_id UUID NOT NULL REFERENCES health_appointments (id),
    old_status           VARCHAR(64),
    new_status           VARCHAR(64) NOT NULL,
    reason               TEXT,
    changed_by_user_id   UUID REFERENCES users (id),
    changed_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_health_appointment_status_log_org_parent ON health_appointment_status_log (org_id, health_appointment_id, changed_at);