-- 0071_diginam_demo_seeds.sql
-- Demo certificate + ADVANCED e-signature under the seeded CRAN Root CA
-- (e0000001-0051-…) so /digital-trust cert and signature tabs are non-empty
-- on a fresh migrate. Sandbox simulation only — not a real CA chain.

UPDATE csp_accreditations
SET expires_at = COALESCE(expires_at, now() + interval '5 years')
WHERE id = 'e0000001-0051-4000-8000-000000000001'
  AND deleted_at IS NULL;

INSERT INTO digital_certificates
    (id, org_id, subject_name, subject_org_id, csp_accreditation_id, serial_number,
     public_key_fingerprint, status, not_after, metadata)
VALUES
    (
      'e0000002-0071-4000-8000-000000000001',
      'a0000000-0000-4000-8000-000000000001',
      'Buffr Sandbox DigiNam Demo Subject',
      'a0000000-0000-4000-8000-000000000001',
      'e0000001-0051-4000-8000-000000000001',
      'DEMO0071CERT01',
      'sandbox-demo-fingerprint-0071-not-a-real-key',
      'ISSUED',
      now() + interval '1 year',
      '{"seed": true, "note": "sandbox simulation"}'::jsonb
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO digital_certificate_status_log
    (status_log_id, org_id, certificate_id, old_status, new_status, reason)
VALUES
    (
      'f0000002-0071-4000-8000-000000000001',
      'a0000000-0000-4000-8000-000000000001',
      'e0000002-0071-4000-8000-000000000001',
      NULL,
      'ISSUED',
      'seed: DigiNam demo certificate'
    )
ON CONFLICT (status_log_id) DO NOTHING;

INSERT INTO electronic_signatures
    (id, org_id, signer_name, signer_org_id, document_reference, signature_level,
     certificate_id, signature_payload, status, metadata)
VALUES
    (
      'e0000003-0071-4000-8000-000000000001',
      'a0000000-0000-4000-8000-000000000001',
      'Buffr Sandbox DigiNam Demo Signer',
      'a0000000-0000-4000-8000-000000000001',
      'demo://sandbox/diginam/seed-document',
      'ADVANCED',
      'e0000002-0071-4000-8000-000000000001',
      '{"simulated": true, "seed": true}'::jsonb,
      'CREATED',
      '{"certificate_serial": "DEMO0071CERT01", "seed": true}'::jsonb
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO electronic_signature_status_log
    (status_log_id, org_id, signature_id, old_status, new_status, reason)
VALUES
    (
      'f0000003-0071-4000-8000-000000000001',
      'a0000000-0000-4000-8000-000000000001',
      'e0000003-0071-4000-8000-000000000001',
      NULL,
      'CREATED',
      'seed: DigiNam ADVANCED demo signature'
    )
ON CONFLICT (status_log_id) DO NOTHING;
