-- Merchant and commerce integration simulation (G-113).
-- Synthetic simulation only. No live merchant, marketplace or payment connection.
-- Owned by commerce-service.
-- Rollback: drop the stateful tables and their status logs; delete type_definition rows whose domain starts with merchant_ or commerce_ or order_ or fulfilment_.

-- type definitions
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0297:merchant_type:RETAIL')::uuid, 'merchant_type', 'RETAIL', 'Retail merchant', 1, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:merchant_type:WHOLESALE')::uuid, 'merchant_type', 'WHOLESALE', 'Wholesale merchant', 2, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:merchant_type:MARKETPLACE_SELLER')::uuid, 'merchant_type', 'MARKETPLACE_SELLER', 'Marketplace seller', 3, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:order_status:DRAFT')::uuid, 'order_status', 'DRAFT', 'Draft', 1, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:order_status:PLACED')::uuid, 'order_status', 'PLACED', 'Placed', 2, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:order_status:CONFIRMED')::uuid, 'order_status', 'CONFIRMED', 'Confirmed', 3, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:order_status:FULFILLED')::uuid, 'order_status', 'FULFILLED', 'Fulfilled', 4, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:order_status:CANCELLED')::uuid, 'order_status', 'CANCELLED', 'Cancelled', 5, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:fulfilment_status:REQUESTED')::uuid, 'fulfilment_status', 'REQUESTED', 'Requested', 1, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:fulfilment_status:ACCEPTED')::uuid, 'fulfilment_status', 'ACCEPTED', 'Accepted', 2, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:fulfilment_status:IN_PROGRESS')::uuid, 'fulfilment_status', 'IN_PROGRESS', 'In progress', 3, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:fulfilment_status:COMPLETED')::uuid, 'fulfilment_status', 'COMPLETED', 'Completed', 4, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb),
    (md5('0297:fulfilment_status:FAILED')::uuid, 'fulfilment_status', 'FAILED', 'Failed', 5, true, '{"source":"Buffr Sandbox synthetic commerce"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- electronic transaction basis
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0297:electronic_transaction_basis:COMMERCE_SIMULATION')::uuid, 'electronic_transaction_basis', 'COMMERCE_SIMULATION', 'Synthetic merchant and commerce integration simulation', 25, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 19 (writing)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Synthetic data only; no live merchant, marketplace or payment connection"],"services":["commerce-service"],"status":"SIMULATION","note":"Simulation of merchants, orders, order items and fulfilment requests with invented data. No live marketplace connection."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- merchants: reuse existing merchants table; add commerce columns if missing
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS merchant_ref VARCHAR(64);
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS merchant_type_code VARCHAR(64) NOT NULL DEFAULT 'RETAIL';
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255);
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS region_code VARCHAR(64);
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id);
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'merchants_org_ref_unique') THEN
    ALTER TABLE merchants ADD CONSTRAINT merchants_org_ref_unique UNIQUE (org_id, merchant_ref);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS merchant_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    merchant_id UUID NOT NULL,
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- merchant_orders
CREATE TABLE merchant_orders (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    order_ref VARCHAR(64) NOT NULL,
    merchant_id UUID,
    customer_ref VARCHAR(128),
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, order_ref)
);

CREATE TABLE order_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    order_id UUID NOT NULL REFERENCES merchant_orders(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- order_items
CREATE TABLE order_items (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    order_id UUID NOT NULL REFERENCES merchant_orders(id),
    sku VARCHAR(128) NOT NULL,
    description VARCHAR(512),
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

-- fulfilment_requests
CREATE TABLE fulfilment_requests (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    request_ref VARCHAR(64) NOT NULL,
    order_id UUID REFERENCES merchant_orders(id),
    merchant_id UUID,
    status VARCHAR(32) NOT NULL DEFAULT 'REQUESTED',
    notes TEXT,
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, request_ref)
);

CREATE TABLE fulfilment_request_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    fulfilment_request_id UUID NOT NULL REFERENCES fulfilment_requests(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
