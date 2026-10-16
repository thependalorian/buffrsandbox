-- Routes that refuse a request without an Idempotency-Key. These are the money-moving hops called only between services, whose callers send a derived key. Entry points used by the console (payments, instructions, authorizations) are added when the console sends keys.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('3a97530f-06de-4dec-91e5-ed044659523e', 'idempotency_required_route', 'niss-service:/settlements/from-clearing', 'Settlement of a clearing batch position, called by the clearing service', 1, true, '{}'::jsonb),
    ('e8e26df4-ba0b-40cb-ac8c-9621ef560c3c', 'idempotency_required_route', 'sadc-rtgs-service:/payments', 'Regional settlement payment, called by the settlement service for cross-border payments', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
