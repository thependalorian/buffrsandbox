-- Logistics, warehousing, shipment, fleet, last-mile, trade, returns and licensing simulation (G-114 to G-120).
-- Synthetic simulation only. No live carrier, customs, merchant or CRAN connection.
-- Owned by logistics-service and licensing-service.
-- Rollback: drop the stateful tables and their status logs; delete type_definition rows whose domain starts with inventory_, warehouse_, shipment_, fleet_, delivery_, trade_, returns_, licensing_.

-- type definitions
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0298:inventory_status:IN_STOCK')::uuid, 'inventory_status', 'IN_STOCK', 'In stock', 1, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:inventory_status:RESERVED')::uuid, 'inventory_status', 'RESERVED', 'Reserved', 2, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:inventory_status:DISPATCHED')::uuid, 'inventory_status', 'DISPATCHED', 'Dispatched', 3, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:shipment_status:QUOTED')::uuid, 'shipment_status', 'QUOTED', 'Quoted', 1, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:shipment_status:BOOKED')::uuid, 'shipment_status', 'BOOKED', 'Booked', 2, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:shipment_status:IN_TRANSIT')::uuid, 'shipment_status', 'IN_TRANSIT', 'In transit', 3, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:shipment_status:DELIVERED')::uuid, 'shipment_status', 'DELIVERED', 'Delivered', 4, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:shipment_status:FAILED')::uuid, 'shipment_status', 'FAILED', 'Failed', 5, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:vehicle_status:AVAILABLE')::uuid, 'vehicle_status', 'AVAILABLE', 'Available', 1, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:vehicle_status:ON_ROUTE')::uuid, 'vehicle_status', 'ON_ROUTE', 'On route', 2, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:vehicle_status:MAINTENANCE')::uuid, 'vehicle_status', 'MAINTENANCE', 'Maintenance', 3, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:delivery_status:ATTEMPTED')::uuid, 'delivery_status', 'ATTEMPTED', 'Attempted', 1, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:delivery_status:DELIVERED')::uuid, 'delivery_status', 'DELIVERED', 'Delivered', 2, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:delivery_status:FAILED')::uuid, 'delivery_status', 'FAILED', 'Failed', 3, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:trade_status:DECLARED')::uuid, 'trade_status', 'DECLARED', 'Declared', 1, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:trade_status:CLEARED')::uuid, 'trade_status', 'CLEARED', 'Cleared', 2, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:trade_status:HELD')::uuid, 'trade_status', 'HELD', 'Held', 3, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:return_status:REQUESTED')::uuid, 'return_status', 'REQUESTED', 'Requested', 1, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:return_status:APPROVED')::uuid, 'return_status', 'APPROVED', 'Approved', 2, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:return_status:COMPLETED')::uuid, 'return_status', 'COMPLETED', 'Completed', 3, true, '{"source":"Buffr Sandbox synthetic logistics"}'::jsonb),
    (md5('0298:licence_status:ACTIVE')::uuid, 'licence_status', 'ACTIVE', 'Active', 1, true, '{"source":"CRAN postal licensing framework (reference)"}'::jsonb),
    (md5('0298:licence_status:SUSPENDED')::uuid, 'licence_status', 'SUSPENDED', 'Suspended', 2, true, '{"source":"CRAN postal licensing framework (reference)"}'::jsonb),
    (md5('0298:licence_status:REVOKED')::uuid, 'licence_status', 'REVOKED', 'Revoked', 3, true, '{"source":"CRAN postal licensing framework (reference)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- electronic transaction basis
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0298:electronic_transaction_basis:LOGISTICS_SIMULATION')::uuid, 'electronic_transaction_basis', 'LOGISTICS_SIMULATION', 'Synthetic logistics, warehousing, shipment, fleet, last-mile, trade, returns and licensing simulation', 26, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 19 (writing)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Synthetic data only; no live carrier, customs, merchant or CRAN connection"],"services":["logistics-service","licensing-service"],"status":"SIMULATION","note":"Simulation of inventory, warehouses, shipments, fleet, deliveries, trade declarations, returns and CRAN licensing with invented data."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- warehouses (G-114)
CREATE TABLE warehouses (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    warehouse_ref VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    region_code VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, warehouse_ref)
);

CREATE TABLE warehouse_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    warehouse_id UUID NOT NULL REFERENCES warehouses(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- inventory items (G-114)
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    sku VARCHAR(128) NOT NULL,
    description VARCHAR(512),
    warehouse_id UUID REFERENCES warehouses(id),
    quantity INTEGER NOT NULL DEFAULT 0,
    reserved_quantity INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'IN_STOCK',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, sku, warehouse_id)
);

CREATE TABLE inventory_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    inventory_item_id UUID NOT NULL REFERENCES inventory_items(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- shipments (G-115)
CREATE TABLE shipments (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    shipment_ref VARCHAR(64) NOT NULL,
    merchant_order_id UUID REFERENCES merchant_orders(id),
    origin_region VARCHAR(64),
    destination_region VARCHAR(64),
    service_type_code VARCHAR(64),
    quoted_amount NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    status VARCHAR(32) NOT NULL DEFAULT 'QUOTED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, shipment_ref)
);

CREATE TABLE shipment_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    shipment_id UUID NOT NULL REFERENCES shipments(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE parcels (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    parcel_ref VARCHAR(64) NOT NULL,
    shipment_id UUID REFERENCES shipments(id),
    weight_kg NUMERIC(15,3),
    status VARCHAR(32) NOT NULL DEFAULT 'QUOTED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, parcel_ref)
);

-- vehicles (G-116)
CREATE TABLE vehicles (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    vehicle_ref VARCHAR(64) NOT NULL,
    registration VARCHAR(64),
    vehicle_type VARCHAR(64),
    region_code VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, vehicle_ref)
);

CREATE TABLE vehicle_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    vehicle_id UUID NOT NULL REFERENCES vehicles(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE manifests (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    manifest_ref VARCHAR(64) NOT NULL,
    vehicle_id UUID REFERENCES vehicles(id),
    shipment_id UUID REFERENCES shipments(id),
    status VARCHAR(32) NOT NULL DEFAULT 'QUOTED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, manifest_ref)
);

-- deliveries (G-117)
CREATE TABLE deliveries (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    delivery_ref VARCHAR(64) NOT NULL,
    shipment_id UUID REFERENCES shipments(id),
    parcel_id UUID REFERENCES parcels(id),
    attempt_no INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(32) NOT NULL DEFAULT 'ATTEMPTED',
    proof_of_delivery_ref VARCHAR(128),
    cold_chain BOOLEAN NOT NULL DEFAULT false,
    temperature_min_c NUMERIC(6,2),
    temperature_max_c NUMERIC(6,2),
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, delivery_ref)
);

CREATE TABLE delivery_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    delivery_id UUID NOT NULL REFERENCES deliveries(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- trade declarations (G-118)
CREATE TABLE trade_declarations (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    declaration_ref VARCHAR(64) NOT NULL,
    shipment_id UUID REFERENCES shipments(id),
    customs_ref VARCHAR(128),
    status VARCHAR(32) NOT NULL DEFAULT 'DECLARED',
    notes TEXT,
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, declaration_ref)
);

CREATE TABLE trade_declaration_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    trade_declaration_id UUID NOT NULL REFERENCES trade_declarations(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- returns (G-119)
CREATE TABLE returns (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    return_ref VARCHAR(64) NOT NULL,
    shipment_id UUID REFERENCES shipments(id),
    merchant_order_id UUID REFERENCES merchant_orders(id),
    reason TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'REQUESTED',
    refund_amount NUMERIC(15,2),
    currency_code CHAR(3) NOT NULL DEFAULT 'NAD',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, return_ref)
);

CREATE TABLE return_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    return_id UUID NOT NULL REFERENCES returns(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- licences (G-120)
CREATE TABLE licences (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    licence_ref VARCHAR(64) NOT NULL,
    operator_name VARCHAR(255) NOT NULL,
    licence_type VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    issued_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, licence_ref)
);

CREATE TABLE licence_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    licence_id UUID NOT NULL REFERENCES licences(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
