-- 0123_fault_scenario_catalogue.sql
-- The bank simulator's per-request fault catalogue grows from five to twelve scenarios (header x-fault-scenario). Each is a configuration row:
-- http_status and message for a failure, or delay_ms for a slow answer that then proceeds normally. Adding a scenario is an insert.
-- Rollback: delete the seven added rows.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0123:fault_scenario_code:INSUFFICIENT_FUNDS')::uuid, 'fault_scenario_code', 'INSUFFICIENT_FUNDS', 'Insufficient funds', 6, true, '{"http_status": 422, "message": "insufficient_funds"}'::jsonb),
    (md5('0123:fault_scenario_code:ACCOUNT_CLOSED')::uuid, 'fault_scenario_code', 'ACCOUNT_CLOSED', 'Account closed', 7, true, '{"http_status": 409, "message": "account_closed"}'::jsonb),
    (md5('0123:fault_scenario_code:DUPLICATE_PAYMENT')::uuid, 'fault_scenario_code', 'DUPLICATE_PAYMENT', 'Duplicate payment detected', 8, true, '{"http_status": 409, "message": "duplicate_payment"}'::jsonb),
    (md5('0123:fault_scenario_code:LIMIT_EXCEEDED')::uuid, 'fault_scenario_code', 'LIMIT_EXCEEDED', 'Transaction limit exceeded', 9, true, '{"http_status": 422, "message": "transaction_limit_exceeded"}'::jsonb),
    (md5('0123:fault_scenario_code:SCA_REQUIRED')::uuid, 'fault_scenario_code', 'SCA_REQUIRED', 'Strong customer authentication required', 10, true, '{"http_status": 403, "message": "strong_customer_authentication_required"}'::jsonb),
    (md5('0123:fault_scenario_code:BAD_GATEWAY')::uuid, 'fault_scenario_code', 'BAD_GATEWAY', 'Bank gateway error', 11, true, '{"http_status": 502, "message": "bank_gateway_error"}'::jsonb),
    (md5('0123:fault_scenario_code:SLOW_RESPONSE')::uuid, 'fault_scenario_code', 'SLOW_RESPONSE', 'Slow answer (3 seconds), then normal', 12, true, '{"delay_ms": 3000}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
