-- An assessment in arrears that has received part of its capital is PART_PAID. Settling the capital under the amnesty programme must
-- still be able to close it, so PART_PAID may move to SETTLED_UNDER_AMNESTY. Configuration only. Rollback: restore the previous next list.

UPDATE type_definition
SET metadata = jsonb_set(metadata, '{next}', '["PAID","IN_ARREARS","SETTLED_UNDER_AMNESTY"]'::jsonb), updated_at = now()
WHERE domain = 'tax_assessment_status' AND code = 'PART_PAID';
