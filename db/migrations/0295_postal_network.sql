-- Postal network and provider directory simulation (G-112).
-- Synthetic simulation only. No live NamPost, CRAN or customs connection.
-- Owned by postal-network-service.
-- Rollback: drop the three stateful tables and their status logs; delete type_definition rows whose domain starts with postal_.

-- type definitions
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0295:postal_operator_type:DESIGNATED_POSTAL_OPERATOR')::uuid, 'postal_operator_type', 'DESIGNATED_POSTAL_OPERATOR', 'Designated postal operator', 1, true, '{"source":"CRAN postal licensing framework (reference)"}'::jsonb),
    (md5('0295:postal_operator_type:PRIVATE_COURIER')::uuid, 'postal_operator_type', 'PRIVATE_COURIER', 'Private courier', 2, true, '{"source":"CRAN postal licensing framework (reference)"}'::jsonb),
    (md5('0295:postal_operator_type:COLLECTION_AGENT')::uuid, 'postal_operator_type', 'COLLECTION_AGENT', 'Collection agent', 3, true, '{"source":"CRAN postal licensing framework (reference)"}'::jsonb),
    (md5('0295:postal_node_type:POST_OFFICE')::uuid, 'postal_node_type', 'POST_OFFICE', 'Post office', 1, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_node_type:AGENCY')::uuid, 'postal_node_type', 'AGENCY', 'Agency', 2, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_node_type:COLLECTION_POINT')::uuid, 'postal_node_type', 'COLLECTION_POINT', 'Collection point', 3, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_node_type:PARCEL_LOCKER')::uuid, 'postal_node_type', 'PARCEL_LOCKER', 'Parcel locker', 4, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_node_type:SORTING_CENTRE')::uuid, 'postal_node_type', 'SORTING_CENTRE', 'Sorting centre', 5, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_node_type:REGIONAL_HUB')::uuid, 'postal_node_type', 'REGIONAL_HUB', 'Regional hub', 6, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_node_type:BONDED_DEPOT')::uuid, 'postal_node_type', 'BONDED_DEPOT', 'Bonded depot', 7, true, '{"source":"NamPost public network information"}'::jsonb),
    (md5('0295:postal_service_type:DOMESTIC_PARCEL')::uuid, 'postal_service_type', 'DOMESTIC_PARCEL', 'Domestic parcel', 1, true, '{"source":"NamPost public service information"}'::jsonb),
    (md5('0295:postal_service_type:INTERNATIONAL_PARCEL')::uuid, 'postal_service_type', 'INTERNATIONAL_PARCEL', 'International parcel', 2, true, '{"source":"NamPost public service information"}'::jsonb),
    (md5('0295:postal_service_type:EXPRESS_COURIER')::uuid, 'postal_service_type', 'EXPRESS_COURIER', 'Express courier', 3, true, '{"source":"NamPost public service information"}'::jsonb),
    (md5('0295:postal_service_type:REGISTERED_MAIL')::uuid, 'postal_service_type', 'REGISTERED_MAIL', 'Registered mail', 4, true, '{"source":"NamPost public service information"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- electronic transaction basis
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0295:electronic_transaction_basis:POSTAL_NETWORK_SIMULATION')::uuid, 'electronic_transaction_basis', 'POSTAL_NETWORK_SIMULATION', 'Synthetic postal network and provider directory simulation', 24, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 19 (writing)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Synthetic data only; no live NamPost, CRAN or customs connection","Communications Act and CRAN postal licensing framework (reference)"],"services":["postal-network-service"],"status":"SIMULATION","note":"Simulation of postal operators, service points, hubs and collection locations with invented data. No live NamPost connection, no real licence verification."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- postal_operators
CREATE TABLE postal_operators (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    operator_ref VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    operator_type_code VARCHAR(64) NOT NULL,
    licence_ref VARCHAR(128),
    region_code VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, operator_ref)
);

CREATE TABLE postal_operator_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    postal_operator_id UUID NOT NULL REFERENCES postal_operators(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- postal_service_points
CREATE TABLE postal_service_points (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    point_ref VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    point_type_code VARCHAR(64) NOT NULL,
    operator_id UUID REFERENCES postal_operators(id),
    address TEXT,
    region_code VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, point_ref)
);

CREATE TABLE postal_service_point_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    postal_service_point_id UUID NOT NULL REFERENCES postal_service_points(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- postal_hubs
CREATE TABLE postal_hubs (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    hub_ref VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    hub_type_code VARCHAR(64) NOT NULL,
    operator_id UUID REFERENCES postal_operators(id),
    region_code VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, hub_ref)
);

CREATE TABLE postal_hub_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    postal_hub_id UUID NOT NULL REFERENCES postal_hubs(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- indexes (org_id first, partial on deleted_at)
CREATE INDEX idx_postal_operators_org_name ON postal_operators (org_id, name) WHERE deleted_at IS NULL;
CREATE INDEX idx_postal_service_points_org_region ON postal_service_points (org_id, region_code) WHERE deleted_at IS NULL;
CREATE INDEX idx_postal_hubs_org_region ON postal_hubs (org_id, region_code) WHERE deleted_at IS NULL;