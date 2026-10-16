-- 0127_open_banking_standard_alignment.sql
-- Alignment with the Namibian Open Banking Standards v1.0 (Bank of Namibia, final 25 April 2025):
--  * section 9.5.2 defines the scopes banking:accounts.basic.read, banking:payments.write and banking:payments.read (the status of a payment).
--    The sandbox had used banking:payments.read for confirmation of funds; the standards define no confirmation of funds and no confirmation of
--    payee, so those become sandbox extensions: sandbox:funds.confirm and sandbox:payee.verify.
--  * section 9.5.3 sets the maximum consent duration at 180 days (the sandbox had used 90, carried over from a prototype without a source).
--  * section 9.5.1 recommends an authorisation code lifetime of at most 10 minutes.
-- Both numbers become configuration. Scope texts follow the renamed scopes; reviewed translations keep their review status.
-- Rollback: delete the open_banking_policy and new consent_scope_text rows; reactivate the old payee.verify rows; restore the payments.read texts.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0127:open_banking_policy:MAX_CONSENT_DAYS')::uuid, 'open_banking_policy', 'MAX_CONSENT_DAYS', 'Maximum consent duration in days', 1, true, '{"value": 180, "source": "Namibian Open Banking Standards v1.0, section 9.5.3"}'::jsonb),
    (md5('0127:open_banking_policy:AUTH_CODE_MAX_MINUTES')::uuid, 'open_banking_policy', 'AUTH_CODE_MAX_MINUTES', 'Longest lifetime of an authorisation code in minutes', 2, true, '{"value": 10, "source": "Namibian Open Banking Standards v1.0, section 9.5.1 (recommended)"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

-- The old confirmation-of-funds text moves to its sandbox scope; the old payee text is renamed.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('0127:consent_scope_text:' || 'sandbox:funds.confirm/' || (t.metadata->>'locale'))::uuid, 'consent_scope_text',
       'sandbox:funds.confirm/' || (t.metadata->>'locale'), t.label, t.sort_order, true, t.metadata || '{"scope": "sandbox:funds.confirm"}'::jsonb
FROM type_definition t WHERE t.domain = 'consent_scope_text' AND t.code LIKE 'banking:payments.read/%'
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('0127:consent_scope_text:' || 'sandbox:payee.verify/' || (t.metadata->>'locale'))::uuid, 'consent_scope_text',
       'sandbox:payee.verify/' || (t.metadata->>'locale'), t.label, t.sort_order, true, t.metadata || '{"scope": "sandbox:payee.verify"}'::jsonb
FROM type_definition t WHERE t.domain = 'consent_scope_text' AND t.code LIKE 'banking:payee.verify/%'
ON CONFLICT (domain, code) DO NOTHING;
UPDATE type_definition SET active = false WHERE domain = 'consent_scope_text' AND code LIKE 'banking:payee.verify/%';

-- banking:payments.read now means what the standards say: read the status of a payment.
UPDATE type_definition SET label = 'See the status of payments',
  metadata = metadata || '{"description": "See whether the payments you made through the app have gone through", "example": "Payment accepted / completed"}'::jsonb
WHERE domain = 'consent_scope_text' AND code = 'banking:payments.read/en';
UPDATE type_definition SET label = 'Sien die status van betalings',
  metadata = metadata || '{"description": "Sien of die betalings wat jy deur die toepassing gemaak het deurgegaan het", "example": "Betaling aanvaar / voltooi", "review_status": "UNREVIEWED"}'::jsonb - 'reviewed_by_user_id' - 'reviewed_at' - 'review_notes'
WHERE domain = 'consent_scope_text' AND code = 'banking:payments.read/af';
