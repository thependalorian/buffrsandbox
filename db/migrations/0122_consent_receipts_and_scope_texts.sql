-- 0122_consent_receipts_and_scope_texts.sql
-- W3: a customer who approves open banking access receives a signed consent receipt, and the consent screen shows each permission in plain
-- language. Receipts are immutable events (a corrected receipt is a new row). Scope texts are configuration: English needs no review;
-- Afrikaans and Otjiherero rows stay UNREVIEWED, and are not shown to customers, until a named reviewer marks them REVIEWED.
-- Rollback: DROP TABLE consent_receipt_events; DELETE the consent_scope_text and consent_text_review_status rows.

CREATE TABLE consent_receipt_events (
    id                  UUID PRIMARY KEY,
    org_id              UUID NOT NULL REFERENCES organizations (org_id),
    consent_id          UUID NOT NULL REFERENCES consent_records (id),
    locale_code         VARCHAR(8) NOT NULL,
    body                JSONB NOT NULL,
    content_hash        CHAR(64) NOT NULL,
    signature           TEXT NOT NULL,
    signing_key_version INTEGER NOT NULL,
    issued_by_user_id   UUID REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_consent_receipt_events_consent ON consent_receipt_events (org_id, consent_id, created_at DESC);

COMMENT ON TABLE consent_receipt_events IS 'Signed receipts issued to a customer for a consent they approved; immutable, a corrected receipt is a new row. [domain: 21 Consent records; class: restricted; stateful: event]';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0122:consent_text_review_status:NOT_REQUIRED')::uuid, 'consent_text_review_status', 'NOT_REQUIRED', 'Source language, no translation review needed', 1, true, '{}'::jsonb),
    (md5('0122:consent_text_review_status:UNREVIEWED')::uuid, 'consent_text_review_status', 'UNREVIEWED', 'Awaiting a native reviewer; not shown to customers', 2, true, '{}'::jsonb),
    (md5('0122:consent_text_review_status:REVIEWED')::uuid, 'consent_text_review_status', 'REVIEWED', 'Reviewed by a named person; shown to customers', 3, true, '{}'::jsonb),
    (md5('0122:consent_text_review_status:REJECTED')::uuid, 'consent_text_review_status', 'REJECTED', 'Reviewed and not accepted; not shown', 4, true, '{}'::jsonb),
    (md5('0122:key_purpose:CONSENT_RECEIPT')::uuid, 'key_purpose', 'CONSENT_RECEIPT', 'Consent receipt signing', 5, true, '{"custody": "OPERATOR", "rotation_days": 180}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0122:consent_scope_text:openid/en')::uuid, 'consent_scope_text', 'openid/en', 'Confirm who you are', 1, true, '{"scope": "openid", "locale": "en", "description": "Let [TPP Name] recognise you as the person who approved this access", "risk": "low", "example": "Your user identifier, not your name or contact details", "review_status": "NOT_REQUIRED"}'::jsonb),
    (md5('0122:consent_scope_text:banking:accounts.basic.read/en')::uuid, 'consent_scope_text', 'banking:accounts.basic.read/en', 'View your accounts, balances and transactions', 2, true, '{"scope": "banking:accounts.basic.read", "locale": "en", "description": "See the accounts you hold at this bank, the balance of each, and the transactions on them", "risk": "medium", "example": "Account ****1234 - Active - N$4,567.89", "review_status": "NOT_REQUIRED"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payments.read/en')::uuid, 'consent_scope_text', 'banking:payments.read/en', 'Check whether you have enough money', 3, true, '{"scope": "banking:payments.read", "locale": "en", "description": "Ask the bank for a yes or no on whether your account can cover a payment, without seeing your balance", "risk": "low", "example": "Can N$500 be paid? Yes", "review_status": "NOT_REQUIRED"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payments.write/en')::uuid, 'consent_scope_text', 'banking:payments.write/en', 'Make payments from your account', 4, true, '{"scope": "banking:payments.write", "locale": "en", "description": "Create payments from your account on your behalf", "risk": "high", "example": "Pay N$500 to a beneficiary", "review_status": "NOT_REQUIRED"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payee.verify/en')::uuid, 'consent_scope_text', 'banking:payee.verify/en', 'Check the name of someone you pay', 5, true, '{"scope": "banking:payee.verify", "locale": "en", "description": "Check that the name you give for a person or business matches the account you are paying", "risk": "low", "example": "Name matches account: Yes", "review_status": "NOT_REQUIRED"}'::jsonb),
    (md5('0122:consent_scope_text:openid/af')::uuid, 'consent_scope_text', 'openid/af', 'Bevestig wie jy is', 6, true, '{"scope": "openid", "locale": "af", "description": "Laat [TPP Name] jou herken as die persoon wat hierdie toegang goedgekeur het", "risk": "low", "example": "Jou gebruikeridentifiseerder, nie jou naam of kontakbesonderhede nie", "review_status": "UNREVIEWED", "source": "drafted for this sandbox; awaiting a native reviewer"}'::jsonb),
    (md5('0122:consent_scope_text:banking:accounts.basic.read/af')::uuid, 'consent_scope_text', 'banking:accounts.basic.read/af', 'Sien jou rekeninge, saldo''s en transaksies', 7, true, '{"scope": "banking:accounts.basic.read", "locale": "af", "description": "Sien die rekeninge wat jy by hierdie bank het, die saldo van elkeen en die transaksies daarop", "risk": "medium", "example": "Rekening ****1234 - Aktief - N$4,567.89", "review_status": "UNREVIEWED", "source": "drafted for this sandbox; awaiting a native reviewer"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payments.read/af')::uuid, 'consent_scope_text', 'banking:payments.read/af', 'Kyk of jy genoeg geld het', 8, true, '{"scope": "banking:payments.read", "locale": "af", "description": "Vra die bank ja of nee of jou rekening ''n betaling kan dek, sonder om jou saldo te sien", "risk": "low", "example": "Kan N$500 betaal word? Ja", "review_status": "UNREVIEWED", "source": "drafted for this sandbox; awaiting a native reviewer"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payments.write/af')::uuid, 'consent_scope_text', 'banking:payments.write/af', 'Maak betalings vanaf jou rekening', 9, true, '{"scope": "banking:payments.write", "locale": "af", "description": "Skep betalings vanaf jou rekening namens jou", "risk": "high", "example": "Betaal N$500 aan ''n begunstigde", "review_status": "UNREVIEWED", "source": "drafted for this sandbox; awaiting a native reviewer"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payee.verify/af')::uuid, 'consent_scope_text', 'banking:payee.verify/af', 'Kontroleer die naam van iemand wat jy betaal', 10, true, '{"scope": "banking:payee.verify", "locale": "af", "description": "Kontroleer dat die naam wat jy gee by die rekening pas waarheen jy betaal", "risk": "low", "example": "Naam pas by rekening: Ja", "review_status": "UNREVIEWED", "source": "drafted for this sandbox; awaiting a native reviewer"}'::jsonb),
    (md5('0122:consent_scope_text:banking:accounts.basic.read/hz')::uuid, 'consent_scope_text', 'banking:accounts.basic.read/hz', 'Omakauntit Yomvula', 11, true, '{"scope": "banking:accounts.basic.read", "locale": "hz", "description": "Omakauntit yomvula, oshitopolwa (savings, current), noshilongwa", "risk": "medium", "example": "Account: FNB Savings (62-1234-5678-9) - Okukala", "review_status": "UNREVIEWED", "source": "ported from the earlier prototype; not verified as Otjiherero"}'::jsonb),
    (md5('0122:consent_scope_text:banking:payments.write/hz')::uuid, 'consent_scope_text', 'banking:payments.write/hz', 'Okukala Omalongo (Payments)', 12, true, '{"scope": "banking:payments.write", "locale": "hz", "description": "Allow [TPP Name] to create payments from your account", "risk": "high", "example": "Pay N$500", "review_status": "UNREVIEWED", "source": "ported from the earlier prototype; not verified as Otjiherero"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sandbox_app') THEN
        RETURN;
    END IF;
    REVOKE UPDATE, DELETE, TRUNCATE ON consent_receipt_events FROM sandbox_app;
END
$$;
