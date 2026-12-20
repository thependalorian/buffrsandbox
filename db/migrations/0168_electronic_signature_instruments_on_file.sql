-- Supersedes the source text of 0155 (status UNCONFIRMED, commencement not on file) and 0156 ("GN 182 of 2026 (text not on file)").
-- The instruments are now on file: GN 182/2026 (GG 8949, in force 15 June 2026), CRAN GN 401/2026 (GG 8948), GN 335/2025 reg 8 (GG 8814),
-- GN 953/2025 (GG 8808), Electronic Transactions Act 4 of 2019 section 20 and Chapter 5 sections 41 to 48. Config only.
-- Rollback: restore the 0156 metadata source values.
UPDATE type_definition
   SET metadata = metadata || '{"status":"IN_OPERATION","source":"GN 182/2026 (GG 8949, in force 15 June 2026); CRAN GN 401/2026 (GG 8948); GN 335/2025 reg 8 (GG 8814); GN 953/2025 (GG 8808); Electronic Transactions Act 4 of 2019 section 20 and Chapter 5 sections 41 to 48"}'::jsonb,
       updated_at = now()
 WHERE domain = 'electronic_transaction_basis' AND code = 'ELECTRONIC_SIGNATURE_AND_ACCREDITATION';
UPDATE type_definition
   SET metadata = metadata || '{"status":"IN_OPERATION","source":"GN 182/2026 (GG 8949, in force 15 June 2026); CRAN GN 401/2026 (GG 8948); GN 335/2025 reg 8 (GG 8814); GN 953/2025 (GG 8808); Electronic Transactions Act 4 of 2019 section 20 and Chapter 5 sections 41 to 48"}'::jsonb,
       updated_at = now()
 WHERE domain = 'einvoice_policy' AND code = 'SIGNATURE_BASIS';
