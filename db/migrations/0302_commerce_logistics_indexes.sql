-- Tenant-first partial indexes for commerce and logistics tables (0297 to 0299).
-- Every index starts with org_id. Active-record indexes are partial on deleted_at IS NULL.
-- Rollback: drop the indexes named below.

-- Active entity tables
CREATE INDEX IF NOT EXISTS merchant_orders_org_active ON merchant_orders (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS order_items_org_active ON order_items (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS fulfilment_requests_org_active ON fulfilment_requests (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS warehouses_org_active ON warehouses (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS inventory_items_org_active ON inventory_items (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS shipments_org_active ON shipments (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS parcels_org_active ON parcels (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS vehicles_org_active ON vehicles (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS manifests_org_active ON manifests (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS deliveries_org_active ON deliveries (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS trade_declarations_org_active ON trade_declarations (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS returns_org_active ON returns (org_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS licences_org_active ON licences (org_id, created_at DESC) WHERE deleted_at IS NULL;

-- Immutable status log tables
CREATE INDEX IF NOT EXISTS merchant_status_log_org_changed ON merchant_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS order_status_log_org_changed ON order_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS fulfilment_request_status_log_org_changed ON fulfilment_request_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS warehouse_status_log_org_changed ON warehouse_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS inventory_status_log_org_changed ON inventory_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS shipment_status_log_org_changed ON shipment_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS vehicle_status_log_org_changed ON vehicle_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS delivery_status_log_org_changed ON delivery_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS trade_declaration_status_log_org_changed ON trade_declaration_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS return_status_log_org_changed ON return_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS licence_status_log_org_changed ON licence_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS parcel_status_log_org_changed ON parcel_status_log (org_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS manifest_status_log_org_changed ON manifest_status_log (org_id, changed_at DESC);
