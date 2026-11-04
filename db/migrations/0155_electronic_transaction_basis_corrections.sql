-- Corrects 0153 and 0154. The Electronic Transactions Act 4 of 2019 edition on file (buffr-connect/Regulation & Compliance Resources) states it was
-- brought into force on 16 March 2020 by GN 75/2020 EXCEPT section 20, Chapter 4 and Chapter 5, and marks section 20 and Chapter 5 "not yet in force".
-- 0153 and 0154 said section 20 and Chapter 5 have been in operation since 15 June 2026 under Government Notice 182 of 2026. That later notice is not
-- on file, so the claim is recorded as reported and unconfirmed until the notice text is read. Config only. Rollback: restore the earlier metadata.
UPDATE type_definition SET metadata = metadata || '{"status":"UNCONFIRMED","note":"The Act on file says section 20 and Chapter 5 are not yet in force. A later commencement (reported as Government Notice 182 of 2026, 15 June 2026) is not on file. Only recognised electronic signatures from accredited providers have legal recognition once in force. The sandbox simulates and is not integrated with CRAN."}'::jsonb, updated_at = now()
 WHERE domain = 'electronic_transaction_basis' AND code = 'ELECTRONIC_SIGNATURE_AND_ACCREDITATION';
UPDATE type_definition SET metadata = metadata || '{"value":"Electronic Transactions Act 4 of 2019, section 20 (recognised electronic signature)","source":"Electronic Transactions Act 4 of 2019, section 20; commencement of section 20 is unconfirmed (see ELECTRONIC_SIGNATURE_AND_ACCREDITATION)","status":"UNCONFIRMED"}'::jsonb, updated_at = now()
 WHERE domain = 'einvoice_policy' AND code = 'SIGNATURE_BASIS';
UPDATE type_definition SET metadata = metadata || '{"basis_evidence":"Every state change writes audit evidence through recordAuditEvent (guard:legal-basis): origin and actor, organisation, time, resource and payload, in a hash-chained trail, meeting section 21(1)(a), section 24(1)(c) and section 25(3)."}'::jsonb, updated_at = now()
 WHERE domain = 'electronic_transaction_basis' AND code <> 'SIMULATION_REFERENCE_DATA';
