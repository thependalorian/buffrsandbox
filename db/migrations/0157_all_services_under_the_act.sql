-- Owner instruction 2026-11-04: the sandbox is made of electronic transactions, information and data, so no service sits outside the Electronic
-- Transactions Act 4 of 2019. 0154 classed six services as having no legal effect (NOT_APPLICABLE). That class is withdrawn: synthetic data,
-- simulations, workspaces and institution records are data messages and electronic records (sections 17, 21, 24, 25) like any other.
-- Config only. Rollback: restore the 0154 metadata.
UPDATE type_definition SET label = 'Synthetic data, simulations, workspaces and institution records: data messages and electronic records',
  metadata = metadata || '{"status":"IN_FORCE","eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Synthetic data only (framework boundary B3); no live connection (B4)"],"note":"Every message these services accept is evidence under the same rules as the rest of the platform: hashed, attributed and time-stamped before the handler runs."}'::jsonb, updated_at = now()
 WHERE domain = 'electronic_transaction_basis' AND code = 'SIMULATION_REFERENCE_DATA';
