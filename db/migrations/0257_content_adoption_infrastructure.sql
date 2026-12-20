-- Content hub items, beta program applications, and live demo requests.
-- Sandbox only. Rollback: drop the tables and delete the seeded rows.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0257:content_hub_item:CASE_STUDY_BANK_OF_NAMIBIA')::uuid, 'content_hub_item', 'CASE_STUDY_BANK_OF_NAMIBIA', 'Case study: Bank of Namibia sandbox pilot', 1, true, '{"content_type":"case_study","status":"PUBLISHED"}'::jsonb),
    (md5('0257:content_hub_item:CB_EBOOK')::uuid, 'content_hub_item', 'CB_EBOOK', 'Central bank ebook: synthetic sandbox design', 2, true, '{"content_type":"ebook","status":"PUBLISHED"}'::jsonb),
    (md5('0257:content_hub_item:FSP_EBOOK')::uuid, 'content_hub_item', 'FSP_EBOOK', 'Financial service provider ebook: integration guide', 3, true, '{"content_type":"ebook","status":"PUBLISHED"}'::jsonb),
    (md5('0257:content_hub_item:TECH_VIDEO')::uuid, 'content_hub_item', 'TECH_VIDEO', 'Technical video: workspace egress controls', 4, true, '{"content_type":"video","status":"PUBLISHED"}'::jsonb),
    (md5('0257:content_hub_item:WEBINAR')::uuid, 'content_hub_item', 'WEBINAR', 'Webinar: regulatory reporting in Namibia', 5, true, '{"content_type":"webinar","status":"PUBLISHED"}'::jsonb),
    (md5('0257:content_hub_item:BLOG_POST')::uuid, 'content_hub_item', 'BLOG_POST', 'Blog: synthetic data and referential integrity', 6, true, '{"content_type":"blog","status":"PUBLISHED"}'::jsonb),
    (md5('0257:content_hub_item:PRESS_RELEASE')::uuid, 'content_hub_item', 'PRESS_RELEASE', 'Press release: sandbox pilot announcement', 7, true, '{"content_type":"press","status":"PUBLISHED"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE beta_program_applications (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations (org_id),
    applicant_name VARCHAR(255) NOT NULL,
    applicant_email VARCHAR(255) NOT NULL,
    organisation_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_beta_program_applications_org_status ON beta_program_applications (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE beta_program_application_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations (org_id),
    application_id UUID NOT NULL REFERENCES beta_program_applications (id),
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    reason VARCHAR(500),
    changed_by_user_id UUID,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_beta_program_application_status_log_app ON beta_program_application_status_log (application_id);

CREATE TABLE live_demo_requests (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations (org_id),
    requester_name VARCHAR(255) NOT NULL,
    requester_email VARCHAR(255) NOT NULL,
    organisation_name VARCHAR(255) NOT NULL,
    preferred_date DATE,
    status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_live_demo_requests_org_status ON live_demo_requests (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE live_demo_request_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations (org_id),
    request_id UUID NOT NULL REFERENCES live_demo_requests (id),
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    reason VARCHAR(500),
    changed_by_user_id UUID,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_live_demo_request_status_log_req ON live_demo_request_status_log (request_id);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0257:beta_program_application_status:SUBMITTED')::uuid, 'beta_program_application_status', 'SUBMITTED', 'Submitted', 1, true, '{"next":["UNDER_REVIEW","REJECTED"]}'::jsonb),
    (md5('0257:beta_program_application_status:UNDER_REVIEW')::uuid, 'beta_program_application_status', 'UNDER_REVIEW', 'Under review', 2, true, '{"next":["APPROVED","REJECTED"]}'::jsonb),
    (md5('0257:beta_program_application_status:APPROVED')::uuid, 'beta_program_application_status', 'APPROVED', 'Approved', 3, true, '{"next":[]}'::jsonb),
    (md5('0257:beta_program_application_status:REJECTED')::uuid, 'beta_program_application_status', 'REJECTED', 'Rejected', 4, true, '{"next":[]}'::jsonb),
    (md5('0257:live_demo_request_status:SUBMITTED')::uuid, 'live_demo_request_status', 'SUBMITTED', 'Submitted', 1, true, '{"next":["SCHEDULED","REJECTED"]}'::jsonb),
    (md5('0257:live_demo_request_status:SCHEDULED')::uuid, 'live_demo_request_status', 'SCHEDULED', 'Scheduled', 2, true, '{"next":["COMPLETED","CANCELLED"]}'::jsonb),
    (md5('0257:live_demo_request_status:COMPLETED')::uuid, 'live_demo_request_status', 'COMPLETED', 'Completed', 3, true, '{"next":[]}'::jsonb),
    (md5('0257:live_demo_request_status:CANCELLED')::uuid, 'live_demo_request_status', 'CANCELLED', 'Cancelled', 4, true, '{"next":[]}'::jsonb),
    (md5('0257:live_demo_request_status:REJECTED')::uuid, 'live_demo_request_status', 'REJECTED', 'Rejected', 5, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
