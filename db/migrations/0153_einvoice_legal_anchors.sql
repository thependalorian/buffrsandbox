-- Legal anchors of the e-invoicing simulation. The Electronic Transactions Act 4 of 2019 supplies the footing for electronic records, not
-- the rules for tax invoices: its text (docs/reference and buffr-connect/Regulation & Compliance Resources) has no provision on invoices,
-- value added tax or revenue. Sections 21 (original information), 22 (production of information), 24 (retention of electronic records),
-- 25 (admissibility and evidential weight), 30 (time and place of dispatch and receipt) and 32 (attribution) are the ones that bear on a
-- stored invoice; section 20 (electronic signature) has been in operation since 15 June 2026 under Government Notice 182 of 2026.
-- What a tax invoice must contain, and whether e-invoicing is mandatory, come from tax law (the Value Added Tax Act, 2000, which NamRA
-- administers). Its text is not on file, so that source is recorded as unconfirmed (gap G-045). Configuration only.
-- Rollback: delete the rows added here.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('7d2f6c40-5b0e-5a8e-8a4f-1c6b3d9e2a10', 'einvoice_policy', 'RECORD_INTEGRITY_BASIS', 'Legal footing for the content hash, timestamps and retention of a stored invoice', 2, true,
     '{"value":"Electronic Transactions Act 4 of 2019, sections 21, 22 and 24","source":"Electronic Transactions Act 4 of 2019 (table of contents and text)","note":"Generic rules for electronic records. They do not mention invoices."}'::jsonb),
    ('3a9e1b72-6c4d-5f0a-9b2e-8d7c5e4f3a21', 'einvoice_policy', 'EVIDENCE_BASIS', 'Legal footing for treating a stored invoice as evidence', 3, true,
     '{"value":"Electronic Transactions Act 4 of 2019, sections 25 and 32","source":"Electronic Transactions Act 4 of 2019","note":"Admissibility and evidential weight of data messages, and attribution to the originator."}'::jsonb),
    ('9c5d2e83-7a1b-5e6c-8f3d-2b4a6c8e0f32', 'einvoice_policy', 'SIGNATURE_BASIS', 'Legal footing for a signature on an invoice', 4, true,
     '{"value":"Electronic Transactions Act 4 of 2019, section 20","source":"Government Notice 182 of 2026, Government Gazette 8949","note":"Section 20 and Chapter 5 have been in operation since 15 June 2026. Only signatures from CRAN-accredited providers have legal recognition."}'::jsonb),
    ('5e8f4a91-2d3c-5b7a-9e1f-6a0b8c2d4e43', 'einvoice_policy', 'INVOICE_CONTENT_SOURCE', 'Source of the rules for what a tax invoice contains and whether e-invoicing is mandatory', 5, true,
     '{"value":"Value Added Tax Act, 2000, and any regulation under it","source":"NamRA Strategic Plan 2021 to 2026, executive summary (revenue laws NamRA administers)","status":"UNCONFIRMED","note":"The text is not on file. The sandbox rules are its own framework until the Act and any e-invoicing regulation are read (gap G-045)."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
