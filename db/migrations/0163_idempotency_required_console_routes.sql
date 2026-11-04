-- Closes G-039. The console now sends an Idempotency-Key for every POST (apps/web/lib/api.tsx), and the service-to-service callers of these routes send derived keys (pis-service: card, ach, instant; ips-service: rtgs), so these entry points may require one. Config only. Rollback: delete the rows.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('ad5d69a4-34ab-5e69-a623-64191794e1d9', 'idempotency_required_route', 'ips-service:/payments', 'Instant payment instruction, from the console or the payment initiation service', 3, true, '{}'::jsonb),
    ('bf081daa-6c10-56ab-b839-e2aa8502d09d', 'idempotency_required_route', 'niss-service:/settlements/rtgs', 'Real-time gross settlement, from the console or the instant payment service', 4, true, '{}'::jsonb),
    ('f90afa08-5ff1-5867-b414-f4ab513cb09a', 'idempotency_required_route', 'namclear-service:/instructions', 'Clearing instruction, from the console or the payment initiation service', 5, true, '{}'::jsonb),
    ('747cbd13-7784-5e89-818c-9721f3bf4644', 'idempotency_required_route', 'card-service:/authorizations', 'Card authorisation, from the console or the payment initiation service', 6, true, '{}'::jsonb),
    ('49fbb3ce-58ba-5e58-870e-ae94ac644581', 'idempotency_required_route', 'pis-service:/payments', 'Payment initiation from the console', 7, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
