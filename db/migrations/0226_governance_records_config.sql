-- Governance records, wired (owner agreement 2026-11-10, DEC-34). One owning service, governance-service, writes the platform operator's incident, data request,
-- disposition and vendor records (tables from 0096; evidence_items stays with sandbox-lifecycle-service, capability_register_entries with regulator-workflow-service).
-- Configuration only, no new table: allowed status transitions, the incident taxonomy and severity levels (standard IR-10), the closing rule (IR-12), the notification
-- clocks (IR-4, IR-5, IR-6, IR-10, IR-11), the legal basis of the service, and the first two vendor register entries with their status logs.
-- Rollback: delete the rows whose id starts md5('0226:...'), remove metadata.next from the incident_status and vendor_register_status rows,
-- delete the vendor_register_entries and status log rows seeded here.

-- Status transitions (Wiebe: fixed lists are data; the service reads metadata.next through allowedNext).
UPDATE type_definition SET metadata = metadata || '{"next":["CONTAINED","RESOLVED"]}'::jsonb, updated_at = now() WHERE domain = 'incident_status' AND code = 'OPEN';
UPDATE type_definition SET metadata = metadata || '{"next":["RESOLVED"]}'::jsonb, updated_at = now() WHERE domain = 'incident_status' AND code = 'CONTAINED';
UPDATE type_definition SET metadata = metadata || '{"next":["CLOSED","OPEN"]}'::jsonb, updated_at = now() WHERE domain = 'incident_status' AND code = 'RESOLVED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'incident_status' AND code = 'CLOSED';
UPDATE type_definition SET metadata = metadata || '{"next":["APPROVED","WITHDRAWN"]}'::jsonb, updated_at = now() WHERE domain = 'vendor_register_status' AND code = 'PROPOSED';
UPDATE type_definition SET metadata = metadata || '{"next":["UNDER_REVIEW","WITHDRAWN"]}'::jsonb, updated_at = now() WHERE domain = 'vendor_register_status' AND code = 'APPROVED';
UPDATE type_definition SET metadata = metadata || '{"next":["APPROVED","WITHDRAWN"]}'::jsonb, updated_at = now() WHERE domain = 'vendor_register_status' AND code = 'UNDER_REVIEW';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb, updated_at = now() WHERE domain = 'vendor_register_status' AND code = 'WITHDRAWN';

-- Severity levels of the four-level matrix (standard IR-10): 0 negligible, 1 limited to one constituent, 2 more than one constituent or relevant to one, 3 national or tangible hazard.
UPDATE type_definition SET metadata = metadata || '{"level":0,"meaning":"negligible"}'::jsonb, updated_at = now() WHERE domain = 'incident_severity' AND code = 'LOW';
UPDATE type_definition SET metadata = metadata || '{"level":1,"meaning":"limited to one constituent"}'::jsonb, updated_at = now() WHERE domain = 'incident_severity' AND code = 'MEDIUM';
UPDATE type_definition SET metadata = metadata || '{"level":2,"meaning":"more than one constituent, or relevant to one"}'::jsonb, updated_at = now() WHERE domain = 'incident_severity' AND code = 'HIGH';
UPDATE type_definition SET metadata = metadata || '{"level":3,"meaning":"national, or a tangible hazard"}'::jsonb, updated_at = now() WHERE domain = 'incident_severity' AND code = 'CRITICAL';

-- Incident class taxonomy (standard IR-10), added to the existing incident_type domain next to PARTICIPANT_REPORT and SECURITY.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0226:incident_type:ABUSIVE_CONTENT')::uuid, 'incident_type', 'ABUSIVE_CONTENT', 'Abusive content', 10, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:MALICIOUS_CODE')::uuid, 'incident_type', 'MALICIOUS_CODE', 'Malicious code', 11, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:INFORMATION_GATHERING')::uuid, 'incident_type', 'INFORMATION_GATHERING', 'Information gathering', 12, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:INTRUSION_ATTEMPT')::uuid, 'incident_type', 'INTRUSION_ATTEMPT', 'Intrusion attempt', 13, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:INTRUSION')::uuid, 'incident_type', 'INTRUSION', 'Intrusion', 14, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:AVAILABILITY')::uuid, 'incident_type', 'AVAILABILITY', 'Availability', 15, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:INFORMATION_CONTENT_SECURITY')::uuid, 'incident_type', 'INFORMATION_CONTENT_SECURITY', 'Information content security', 16, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:FRAUD')::uuid, 'incident_type', 'FRAUD', 'Fraud', 17, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:VULNERABLE')::uuid, 'incident_type', 'VULNERABLE', 'Vulnerable', 18, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb),
    (md5('0226:incident_type:OTHER')::uuid, 'incident_type', 'OTHER', 'Other', 19, true, '{"taxonomy":"national_incident_guidelines"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- Timeline event types the standard asks for. A closed incident needs a LESSONS_LEARNED event (IR-12). The four impacts of IR-10 (people, economy, operational, reputational) are recorded as IMPACT_ASSESSMENT events.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0226:incident_event_type:CLASSIFICATION')::uuid, 'incident_event_type', 'CLASSIFICATION', 'Classification', 5, true, '{}'::jsonb),
    (md5('0226:incident_event_type:IMPACT_ASSESSMENT')::uuid, 'incident_event_type', 'IMPACT_ASSESSMENT', 'Impact assessment', 6, true, '{}'::jsonb),
    (md5('0226:incident_event_type:REGULATOR_NOTIFICATION')::uuid, 'incident_event_type', 'REGULATOR_NOTIFICATION', 'Regulator notification', 7, true, '{}'::jsonb),
    (md5('0226:incident_event_type:LESSONS_LEARNED')::uuid, 'incident_event_type', 'LESSONS_LEARNED', 'Lessons learned', 8, true, '{"required_to_close":true}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- Notification clocks, counted from the moment of detection or of classification. strength MUST or SHOULD follows the standard; applies_to says whom the clock binds.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0226:incident_clock:CLASSIFY')::uuid, 'incident_clock', 'CLASSIFY', 'Classify the incident', 1, true, '{"hours":24,"from":"DETECTED","strength":"MUST","requirement":"IR-10","applies_to":"every incident"}'::jsonb),
    (md5('0226:incident_clock:BON_PRELIMINARY')::uuid, 'incident_clock', 'BON_PRELIMINARY', 'Preliminary notice to the Bank of Namibia', 2, true, '{"hours":24,"from":"DETECTED","strength":"MUST","requirement":"IR-4","applies_to":"a successful cyberattack on a regulated participant"}'::jsonb),
    (md5('0226:incident_clock:NAM_CSIRT_MAJOR')::uuid, 'incident_clock', 'NAM_CSIRT_MAJOR', 'Report a major incident to NAM-CSIRT', 3, true, '{"hours":5,"from":"CLASSIFIED","strength":"SHOULD","requirement":"IR-11","applies_to":"an incident that meets the major-incident criteria"}'::jsonb),
    (md5('0226:incident_clock:DATA_PROTECTION_AUTHORITY')::uuid, 'incident_clock', 'DATA_PROTECTION_AUTHORITY', 'Notify the data protection authority', 4, true, '{"hours":72,"from":"DETECTED","strength":"MUST","requirement":"IR-6","applies_to":"a personal data breach likely to cause high risk"}'::jsonb),
    (md5('0226:incident_clock:BON_IMPACT_REPORT')::uuid, 'incident_clock', 'BON_IMPACT_REPORT', 'Impact assessment to the Bank of Namibia', 5, true, '{"hours":720,"from":"DETECTED","strength":"MUST","requirement":"IR-5","applies_to":"a successful cyberattack on a regulated participant"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- Legal basis of the service under the Electronic Transactions Act (guard:legal-basis reads this one line).
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0226:electronic_transaction_basis:GOVERNANCE_RECORDS')::uuid, 'electronic_transaction_basis', 'GOVERNANCE_RECORDS', 'Platform incident, data request, disposition and vendor records', 21, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Bank of Namibia Determination PSD-12, paragraphs 11.7 to 11.15 (incident handling and notification)","Draft Data Protection Bill, sections 8, 9 and 22 (requests and breach notification), a draft"],"services":["governance-service"],"status":"CONFIRMED","note":"Records the operator keeps about its own incidents, requests and vendors. Nothing here is a regulator decision, a licence or a notification sent to an authority: the service records that a notice is due and that one was made.","basis_evidence":"Every state change writes audit evidence through recordAuditEvent (guard:legal-basis): origin and actor, organisation, time, resource and payload, in a hash-chained trail, meeting section 21(1)(a), section 24(1)(c) and section 25(3)."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- First vendor register entries (standard VD-1). The data processing agreement and the assurance report are not confirmed for either, which the purpose text says.
INSERT INTO vendor_register_entries (id, org_id, vendor_kind_code, name, purpose, data_categories, contract_ref, status, review_due_at) VALUES
    (md5('0226:vendor:neon')::uuid, 'a0000000-0000-4000-8000-000000000001', 'PROCESSOR', 'Neon (managed Postgres)', 'Hosts the dev and test database for the platform (synthetic data only, region eu-central-1). Data processing agreement and assurance report: not confirmed.', '["synthetic test data","platform operational records (demonstration accounts)"]'::jsonb, NULL, 'UNDER_REVIEW', '2027-02-10'),
    (md5('0226:vendor:vercel')::uuid, 'a0000000-0000-4000-8000-000000000001', 'SUPPLIER', 'Vercel (static hosting)', 'Serves the public marketing site, which holds no personal data and no application data. Data processing agreement and assurance report: not confirmed.', '[]'::jsonb, NULL, 'UNDER_REVIEW', '2027-02-10')
ON CONFLICT (id) DO NOTHING;

INSERT INTO vendor_register_entry_status_log (status_log_id, org_id, vendor_register_entry_id, old_status, new_status, reason, changed_by_user_id) VALUES
    (md5('0226:vendor_log:neon')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0226:vendor:neon')::uuid, NULL, 'UNDER_REVIEW', 'seeded 2026-11-10: in use, agreements and assurance not yet reviewed', NULL),
    (md5('0226:vendor_log:vercel')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0226:vendor:vercel')::uuid, NULL, 'UNDER_REVIEW', 'seeded 2026-11-10: in use, agreements and assurance not yet reviewed', NULL)
ON CONFLICT (status_log_id) DO NOTHING;
