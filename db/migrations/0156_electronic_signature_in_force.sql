-- Supersedes the status change in 0155. Owner instruction 2026-11-04: the Electronic Transactions Act 4 of 2019 is in force, including section 20 and
-- Chapter 5 (reported commencement 15 June 2026, Government Notice 182 of 2026). The Act edition on file predates that notice and still marks them
-- "not yet in force"; the notice text itself is not on file, so the source is the owner's confirmation. Config only.
-- Rollback: restore the 0155 metadata.
UPDATE type_definition SET metadata = metadata || '{"status":"IN_OPERATION","source":"Owner confirmation 2026-11-04; Government Notice 182 of 2026 (text not on file). The Act edition on file predates the commencement.","note":"Section 20 and Chapter 5 are in operation. Only recognised electronic signatures from CRAN-accredited providers have legal recognition. The sandbox simulates and is not integrated with CRAN."}'::jsonb, updated_at = now()
 WHERE domain = 'electronic_transaction_basis' AND code = 'ELECTRONIC_SIGNATURE_AND_ACCREDITATION';
UPDATE type_definition SET metadata = metadata || '{"value":"Electronic Transactions Act 4 of 2019, section 20 (recognised electronic signature)","source":"Owner confirmation 2026-11-04; Government Notice 182 of 2026 (text not on file)","status":"IN_OPERATION"}'::jsonb, updated_at = now()
 WHERE domain = 'einvoice_policy' AND code = 'SIGNATURE_BASIS';
