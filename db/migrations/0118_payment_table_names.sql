-- 0118_payment_table_names.sql
-- M3 (naming): the open-banking payment tables lose the source prefix and the list suffix. Payment orders and quotes are one
-- concept whichever rail created them. Rows, indexes and foreign keys follow the rename; constraint and index names are
-- renamed to match. The fixed list ob_payment_type becomes payment_type (old rows stay, inactive). Conformance exceptions
-- that name the old tables are re-keyed.
-- Rollback: rename the tables, constraints and indexes back; set the old type_definition rows active and delete payment_type.

ALTER TABLE ob_payment_order_list RENAME TO payment_orders;
ALTER TABLE ob_payment_order_status_log RENAME TO payment_order_status_log;
ALTER TABLE ob_payment_quotes RENAME TO payment_quotes;
ALTER TABLE ob_payment_quote_status_log RENAME TO payment_quote_status_log;

ALTER TABLE payment_orders RENAME CONSTRAINT ob_payment_order_list_pkey TO payment_orders_pkey;
ALTER TABLE payment_order_status_log RENAME CONSTRAINT ob_payment_order_status_log_pkey TO payment_order_status_log_pkey;
ALTER TABLE payment_order_status_log RENAME CONSTRAINT fk_ob_payment_order_status_log_changed_by_user_id TO fk_payment_order_status_log_changed_by_user_id;
ALTER TABLE payment_order_status_log RENAME CONSTRAINT ob_payment_order_status_log_payment_order_id_fkey TO payment_order_status_log_payment_order_id_fkey;
ALTER TABLE payment_quotes RENAME CONSTRAINT ob_payment_quotes_pkey TO payment_quotes_pkey;
ALTER TABLE payment_quote_status_log RENAME CONSTRAINT ob_payment_quote_status_log_pkey TO payment_quote_status_log_pkey;
ALTER TABLE payment_quote_status_log RENAME CONSTRAINT ob_payment_quote_status_log_quote_id_fkey TO payment_quote_status_log_quote_id_fkey;

ALTER INDEX idx_ob_payment_order_list_org_consent RENAME TO idx_payment_orders_org_consent;
ALTER INDEX idx_ob_payment_order_status_log_org RENAME TO idx_payment_order_status_log_org;
ALTER INDEX idx_ob_payment_quote_status_log_quote RENAME TO idx_payment_quote_status_log_quote;
ALTER INDEX idx_ob_payment_quotes_org_status RENAME TO idx_payment_quotes_org_status;
ALTER INDEX idx_ob_payment_quotes_org_order RENAME TO idx_payment_quotes_org_order;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('0118:payment_type:' || code)::uuid, 'payment_type', code, label, sort_order, active, metadata
FROM type_definition WHERE domain = 'ob_payment_type'
ON CONFLICT (domain, code) DO NOTHING;
UPDATE type_definition SET active = false WHERE domain = 'ob_payment_type';

UPDATE type_definition SET code = replace(replace(code, 'ref:ob_payment_order_list.', 'ref:payment_orders.'), 'ref:ob_payment_quotes.', 'ref:payment_quotes.')
WHERE domain = 'conformance_exception' AND (code LIKE 'ref:ob_payment_order_list.%' OR code LIKE 'ref:ob_payment_quotes.%');
