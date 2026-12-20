-- Configure allowed status moves for commerce, logistics and licensing domains (G-113 to G-120).
-- Wiebe: transitions live in type_definition metadata, not in service code.
-- Rollback: remove the next key from metadata for the domains named below.

UPDATE type_definition SET metadata = metadata || '{"next":["PLACED","CANCELLED"]}'::jsonb WHERE domain = 'order_status' AND code = 'DRAFT';
UPDATE type_definition SET metadata = metadata || '{"next":["CONFIRMED","CANCELLED"]}'::jsonb WHERE domain = 'order_status' AND code = 'PLACED';
UPDATE type_definition SET metadata = metadata || '{"next":["FULFILLED","CANCELLED"]}'::jsonb WHERE domain = 'order_status' AND code = 'CONFIRMED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'order_status' AND code IN ('FULFILLED','CANCELLED');

UPDATE type_definition SET metadata = metadata || '{"next":["ACCEPTED","FAILED"]}'::jsonb WHERE domain = 'fulfilment_status' AND code = 'REQUESTED';
UPDATE type_definition SET metadata = metadata || '{"next":["IN_PROGRESS","FAILED"]}'::jsonb WHERE domain = 'fulfilment_status' AND code = 'ACCEPTED';
UPDATE type_definition SET metadata = metadata || '{"next":["COMPLETED","FAILED"]}'::jsonb WHERE domain = 'fulfilment_status' AND code = 'IN_PROGRESS';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'fulfilment_status' AND code IN ('COMPLETED','FAILED');

UPDATE type_definition SET metadata = metadata || '{"next":["BOOKED","FAILED"]}'::jsonb WHERE domain = 'shipment_status' AND code = 'QUOTED';
UPDATE type_definition SET metadata = metadata || '{"next":["IN_TRANSIT","FAILED"]}'::jsonb WHERE domain = 'shipment_status' AND code = 'BOOKED';
UPDATE type_definition SET metadata = metadata || '{"next":["DELIVERED","FAILED"]}'::jsonb WHERE domain = 'shipment_status' AND code = 'IN_TRANSIT';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'shipment_status' AND code IN ('DELIVERED','FAILED');

UPDATE type_definition SET metadata = metadata || '{"next":["DELIVERED","FAILED"]}'::jsonb WHERE domain = 'delivery_status' AND code = 'ATTEMPTED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'delivery_status' AND code IN ('DELIVERED','FAILED');

UPDATE type_definition SET metadata = metadata || '{"next":["CLEARED","HELD"]}'::jsonb WHERE domain = 'trade_status' AND code = 'DECLARED';
UPDATE type_definition SET metadata = metadata || '{"next":["CLEARED"]}'::jsonb WHERE domain = 'trade_status' AND code = 'HELD';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'trade_status' AND code = 'CLEARED';

UPDATE type_definition SET metadata = metadata || '{"next":["APPROVED"]}'::jsonb WHERE domain = 'return_status' AND code = 'REQUESTED';
UPDATE type_definition SET metadata = metadata || '{"next":["COMPLETED"]}'::jsonb WHERE domain = 'return_status' AND code = 'APPROVED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'return_status' AND code = 'COMPLETED';

UPDATE type_definition SET metadata = metadata || '{"next":["SUSPENDED","REVOKED"]}'::jsonb WHERE domain = 'licence_status' AND code = 'ACTIVE';
UPDATE type_definition SET metadata = metadata || '{"next":["ACTIVE","REVOKED"]}'::jsonb WHERE domain = 'licence_status' AND code = 'SUSPENDED';
UPDATE type_definition SET metadata = metadata || '{"next":[]}'::jsonb WHERE domain = 'licence_status' AND code = 'REVOKED';
