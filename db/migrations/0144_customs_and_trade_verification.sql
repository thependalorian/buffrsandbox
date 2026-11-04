-- Customs and trade verification simulation: synthetic traders, declarations with a Unique Consignment Reference, duties, release events and the
-- reconciliation of bank payments against customs declarations. Sandbox only (DEC-20, DEC-21). The reconciliation follows the Trade Verification System
-- described in the NamRA Annual Report 2023/4, section 3.4: payment data from commercial banks is reconciled with customs data to establish the actual
-- movement of goods and the repatriation of export proceeds. The matching rules and tolerance are the sandbox's own (BUFFR_SANDBOX_FRAMEWORK).
-- Rollback: drop the tables created here in reverse order.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('f786d8e8-3df6-5ee6-8d87-10ca46662a9a', 'customs_regime', 'IMPORT', 'Import', 1, true, '{"source":"NamRA Annual Report 2023/4, section 3"}'::jsonb),
    ('44f65051-c600-51bf-8803-54f3f1400099', 'customs_regime', 'EXPORT', 'Export', 2, true, '{"source":"NamRA Annual Report 2023/4, section 3"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('93caa943-9ade-5481-b9bf-8047f5bcd70e', 'border_post', 'WALVIS_BAY_PORT', 'Port of Walvis Bay', 1, true, '{"source":"NamRA Annual Report 2023/4, section 3.5"}'::jsonb),
    ('a1515efd-9b5d-5a21-b1e9-018f96f304f0', 'border_post', 'TRANS_KALAHARI_MAMUNO', 'Trans-Kalahari to Mamuno border post', 2, true, '{"source":"NamRA Annual Report 2023/4, sections 3.5 and the Commissioner message","hours":"24 hours"}'::jsonb),
    ('45e3701e-def0-5f15-8ae9-557f8e1998b3', 'border_post', 'KATIMA_MULILO', 'Katima Mulilo border post', 3, true, '{"source":"NamRA Annual Report 2023/4, Commissioner message","hours":"24 hours"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('83fe22f1-9c7f-53bd-9579-cce7416aeab5', 'customs_trader_status', 'ACTIVE', 'Active', 1, true, '{"next":["SUSPENDED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('80f660c8-f61a-5e66-9eb6-616ac563b3da', 'customs_trader_status', 'SUSPENDED', 'Suspended', 2, true, '{"next":["ACTIVE"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('2dea9b1f-e59e-5181-b8c9-66ac6e5e7542', 'customs_declaration_status', 'LODGED', 'Lodged', 1, true, '{"next":["ASSESSED","REJECTED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('95c55826-083c-5137-a868-1ab1ac766bda', 'customs_declaration_status', 'ASSESSED', 'Assessed', 2, true, '{"next":["PAID","REJECTED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('06ea6c0b-0321-5adc-919d-093ea2885967', 'customs_declaration_status', 'PAID', 'Duties paid', 3, true, '{"next":["RELEASED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('93b5f52b-8726-5c53-a368-5705fc980cb6', 'customs_declaration_status', 'RELEASED', 'Released', 4, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('7d7afd1b-dc20-54d7-a3e2-8ac379b0e0c5', 'customs_declaration_status', 'REJECTED', 'Rejected', 5, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('f650e7eb-fd57-58d0-842c-c58563b644ce', 'customs_release_event', 'LODGED', 'Lodged', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('dcaf4e1b-dbfb-5918-9eb4-ffc1e2094cb3', 'customs_release_event', 'ASSESSED', 'Assessed', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('9bdc8117-4716-58e1-9112-52e9b48d88f0', 'customs_release_event', 'PAID', 'Paid', 3, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('f89ad16b-2f34-5367-9d06-e680f70b19b9', 'customs_release_event', 'RELEASED', 'Released', 4, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('a121940c-d1b2-5efb-a74d-43ab11c02a06', 'customs_duty_type', 'IMPORT_DUTY', 'Import duty', 1, true, '{"source":"NamRA Annual Report 2023/4, Table 7 (international trade)"}'::jsonb),
    ('051d23e8-7574-5d2c-98ee-6240949d6bd9', 'customs_duty_type', 'VALUE_ADDED_TAX_ON_IMPORT', 'Value added tax on imports', 2, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('5bbd251e-d106-573b-becb-34c9d720bec0', 'customs_duty_type', 'ENVIRONMENTAL_LEVY', 'Environmental levy', 3, true, '{"source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb),
    ('751595a3-c0eb-5649-9bac-8711f6bd9454', 'customs_duty_type', 'PLASTIC_ENVIRONMENTAL_LEVY', 'Plastic environmental levy', 4, true, '{"source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb),
    ('a7050e3e-ca8e-5b86-9931-cb21ad896f7d', 'customs_duty_type', 'FUEL_LEVY', 'Fuel levy', 5, true, '{"source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb),
    ('44bed52b-f1d2-58e9-8d75-4de00678a3d9', 'customs_duty_type', 'EXPORT_LEVY', 'Export levy', 6, true, '{"source":"NamRA Annual Report 2023/4, Table 7"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b545eda8-7a8a-59f3-87f0-334ea97e3b8c', 'trade_verification_result', 'MATCHED', 'Declared value matches the bank payment', 1, true, '{"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('d9b0588b-1e2c-56ce-b10e-64bb4b47f49c', 'trade_verification_result', 'PAYMENT_NOT_FOUND', 'No bank payment found for the declaration', 2, true, '{"source":"NamRA Annual Report 2023/4, section 3.4 (payment data reconciled with customs data)"}'::jsonb),
    ('55e5d09b-02b1-529a-bd1a-58ebf970d208', 'trade_verification_result', 'AMOUNT_MISMATCH', 'Bank payment differs from the declared value', 3, true, '{"source":"NamRA Annual Report 2023/4, section 3.4"}'::jsonb),
    ('9709de2c-4e59-5ae9-99cd-99c79ada694b', 'trade_verification_result', 'UNDERVALUATION_SUSPECTED', 'Declared value is below the bank payment', 4, true, '{"source":"NamRA Annual Report 2023/4, section 3.4 (undervaluation as a key risk)"}'::jsonb),
    ('10b9d932-1b7c-5f5e-b72f-f6fca4584e3b', 'trade_verification_result', 'EXPORT_PROCEEDS_OUTSTANDING', 'Export proceeds are not yet repatriated', 5, true, '{"source":"NamRA Annual Report 2023/4, section 3.4 (repatriation of export proceeds)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('d7552f63-f6e3-5a80-9161-1c9698d80a43', 'export_proceeds_status', 'EXPECTED', 'Expected', 1, true, '{"next":["PART_RECEIVED","REPATRIATED","OVERDUE"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('d45a90fc-a259-5f6e-85d0-a62fb84f8df5', 'export_proceeds_status', 'PART_RECEIVED', 'Part received', 2, true, '{"next":["REPATRIATED","OVERDUE"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('0b2c3340-e7da-5ec3-aa1e-d15070f209eb', 'export_proceeds_status', 'REPATRIATED', 'Repatriated', 3, true, '{"next":[],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb),
    ('11575e32-2d90-5354-9d9f-72fd70e1d8d4', 'export_proceeds_status', 'OVERDUE', 'Overdue', 4, true, '{"next":["PART_RECEIVED","REPATRIATED"],"source":"BUFFR_SANDBOX_FRAMEWORK"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('4337c394-a517-54a0-83c7-6777ca5a2f60', 'customs_policy', 'VERIFICATION_TOLERANCE_PERCENT', 'Percent by which a bank payment may differ from the declared value before the result is a mismatch', 1, true, '{"value":0,"unit":"percent","source":"BUFFR_SANDBOX_FRAMEWORK","simulation":true}'::jsonb),
    ('4c3035fe-09b5-5dda-a63c-9cd96512393e', 'customs_policy', 'PORT_RELEASE_REFERENCE_MINUTES', 'Reference average time to clear imported goods at the Port of Walvis Bay, in minutes (19 days, 7 hours, 32 minutes)', 2, true, '{"value":27812,"unit":"minutes","as_at":"2023-12-01","source":"NamRA Annual Report 2023/4, section 3.5 (Time Release Study)"}'::jsonb),
    ('181d4aad-2c06-58c8-9014-4f7f606266de', 'customs_policy', 'EXPORT_PROCEEDS_DUE_DAYS', 'Days after export within which proceeds are expected back, for the sandbox scenario', 3, true, '{"value":30,"unit":"days","source":"BUFFR_SANDBOX_FRAMEWORK","simulation":true,"note":"The report states that proceeds must be repatriated but not the period. Replace with the published value (gap G-045)."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE customs_traders (
    id                 UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    trader_ref         VARCHAR(40) NOT NULL,
    taxpayer_id        UUID,
    legal_name         VARCHAR(255) NOT NULL,
    approved_exporter  BOOLEAN NOT NULL DEFAULT false,
    status             VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_customs_traders_org_ref ON customs_traders (org_id, trader_ref) WHERE deleted_at IS NULL;

CREATE TABLE customs_trader_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    customs_trader_id      UUID NOT NULL REFERENCES customs_traders (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customs_trader_status_log_org_parent ON customs_trader_status_log (org_id, customs_trader_id, changed_at);

CREATE TABLE customs_declarations (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    customs_trader_id      UUID NOT NULL REFERENCES customs_traders (id),
    unique_consignment_ref VARCHAR(64) NOT NULL,
    regime_code            VARCHAR(64) NOT NULL,
    border_post_code       VARCHAR(64) NOT NULL,
    tariff_code            VARCHAR(16),
    goods_description      VARCHAR(255) NOT NULL,
    declared_value_amount  NUMERIC(15,2) NOT NULL,
    currency_code          CHAR(3) NOT NULL DEFAULT 'NAD',
    status                 VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_customs_declarations_org_ucr ON customs_declarations (org_id, unique_consignment_ref) WHERE deleted_at IS NULL;
CREATE INDEX idx_customs_declarations_org_status_border_post_code ON customs_declarations (org_id, status, border_post_code) WHERE deleted_at IS NULL;

CREATE TABLE customs_declaration_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    customs_declaration_id      UUID NOT NULL REFERENCES customs_declarations (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customs_declaration_status_log_org_parent ON customs_declaration_status_log (org_id, customs_declaration_id, changed_at);

CREATE TABLE customs_duties (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    customs_declaration_id UUID NOT NULL REFERENCES customs_declarations (id),
    duty_type_code      VARCHAR(64) NOT NULL,
    rate_percent        NUMERIC(15,4) NOT NULL,
    duty_amount         NUMERIC(15,2) NOT NULL,
    currency_code       CHAR(3) NOT NULL DEFAULT 'NAD',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE INDEX idx_customs_duties_org_declaration ON customs_duties (org_id, customs_declaration_id) WHERE deleted_at IS NULL;

CREATE TABLE customs_release_events (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    customs_declaration_id UUID NOT NULL REFERENCES customs_declarations (id),
    event_code             VARCHAR(64) NOT NULL,
    occurred_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customs_release_events_org_declaration ON customs_release_events (org_id, customs_declaration_id, occurred_at);
CREATE TABLE trade_verification_events (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    customs_declaration_id UUID NOT NULL REFERENCES customs_declarations (id),
    bank_transaction_id    UUID,
    risk_case_id           UUID,
    expected_amount        NUMERIC(15,2) NOT NULL,
    observed_amount        NUMERIC(15,2),
    variance_amount        NUMERIC(15,2),
    currency_code          CHAR(3) NOT NULL DEFAULT 'NAD',
    result_code            VARCHAR(64) NOT NULL,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_trade_verification_events_org_declaration ON trade_verification_events (org_id, customs_declaration_id, created_at);
CREATE TABLE export_proceeds (
    id                     UUID PRIMARY KEY,
    org_id                 UUID NOT NULL REFERENCES organizations (org_id),
    customs_declaration_id UUID NOT NULL REFERENCES customs_declarations (id),
    expected_amount        NUMERIC(15,2) NOT NULL,
    received_amount        NUMERIC(15,2) NOT NULL DEFAULT 0,
    currency_code          CHAR(3) NOT NULL DEFAULT 'NAD',
    due_date               DATE NOT NULL,
    status                 VARCHAR(50) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_export_proceeds_org_declaration ON export_proceeds (org_id, customs_declaration_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_export_proceeds_org_status_due_date ON export_proceeds (org_id, status, due_date) WHERE deleted_at IS NULL;

CREATE TABLE export_proceed_status_log (
    status_log_id      UUID PRIMARY KEY,
    org_id             UUID NOT NULL REFERENCES organizations (org_id),
    export_proceeds_id      UUID NOT NULL REFERENCES export_proceeds (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id UUID REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_export_proceed_status_log_org_parent ON export_proceed_status_log (org_id, export_proceeds_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('0c8530b8-7263-5e4d-9a66-a2df7cb6f908', 'conformance_exception', 'ref:customs_traders.taxpayer_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 1, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb),
    ('1c73538c-5026-5068-83ba-ddeb4794faad', 'conformance_exception', 'ref:trade_verification_events.bank_transaction_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 2, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb),
    ('3fe1e982-9c65-5cc1-b65d-af013adea622', 'conformance_exception', 'ref:trade_verification_events.risk_case_id', 'The referenced record belongs to another service. Services stay unbundled, so no foreign key (decision recorded with migration 0046)', 3, true, '{"owner":"Database owner","category":"CROSS_SERVICE_REFERENCE","review_by":"2027-05-04"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
