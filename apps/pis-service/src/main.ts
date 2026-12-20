import { startService } from '@buffrsandbox/service-kit';
import { connectionStamp, resolveConnectionMode, serviceAuthHeaders, serviceFetch } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Headers,
  Module,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { add, compare, fromMinor, toMinor } from '@buffrsandbox/money';

import { hasScope, introspectToken, SCOPE_PAYMENT_STATUS, SCOPE_PIS } from '@buffrsandbox/open-banking-core';

/**
 * PIS / PISP — Namibia OB §9.2.5 Make Payment, List Beneficiaries, Get Payment Status.
 * Owns: payment_orders, payment_order_status_log (0025),
 *        payment_quotes, payment_quote_status_log (0032 — masterclass B1).
 * Token introspect → oidc-service; ledger → bank-simulator-service;
 * beneficiaries → synthetic-data-service (merchants owner).
 */
const SERVICE_NAME = 'pis-service';
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';
const UPSTREAM_SYNTHETIC = process.env.UPSTREAM_SYNTHETIC || 'http://127.0.0.1:3008';
const UPSTREAM_NAMCLEAR = process.env.UPSTREAM_NAMCLEAR || 'http://127.0.0.1:3026';
const UPSTREAM_IPS = process.env.UPSTREAM_IPS || 'http://127.0.0.1:3029';
const UPSTREAM_CARD = process.env.UPSTREAM_CARD || 'http://127.0.0.1:3034';
const UPSTREAM_CHANNEL = process.env.UPSTREAM_CHANNEL || 'http://127.0.0.1:3036';
const UPSTREAM_POLICY = process.env.UPSTREAM_POLICY || 'http://127.0.0.1:3033';
const UPSTREAM_ECONOMICS = process.env.UPSTREAM_ECONOMICS || 'http://127.0.0.1:3038';
const UPSTREAM_REGULATORY_STATUS =
  process.env.UPSTREAM_REGULATORY_STATUS || 'http://127.0.0.1:3040';
const UPSTREAM_ESIGNATURES = process.env.UPSTREAM_ESIGNATURES || 'http://127.0.0.1:3043';
const UPSTREAM_CERTIFICATES = process.env.UPSTREAM_CERTIFICATES || 'http://127.0.0.1:3042';
/** When true, POST /payments requires DigiNam ADVANCED/RECOGNISED signature evidence. */
const DIGINAM_EVIDENCE_REQUIRED = process.env.DIGINAM_EVIDENCE_REQUIRED === '1';
const POLICY_FAIL_CLOSED = process.env.POLICY_FAIL_CLOSED === 'true';
const ECONOMICS_FAIL_CLOSED = process.env.ECONOMICS_FAIL_CLOSED === 'true';
const DEFAULT_POLICY_VERSION = 'sandbox.default.limits/2026.08.1';
const QUOTE_TTL_MS = 15 * 60 * 1000;

const introspect = (auth?: string, cert?: string) => introspectToken(UPSTREAM_OIDC, auth, cert);

async function writeStatusLog(
  orgId: string,
  paymentOrderId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO payment_order_status_log
       (status_log_id, org_id, payment_order_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, paymentOrderId, oldStatus, newStatus, reason],
  );
}

async function writeQuoteStatusLog(
  orgId: string,
  quoteId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO payment_quote_status_log
       (status_log_id, org_id, quote_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, quoteId, oldStatus, newStatus, reason],
  );
}

/**
 * DigiNam evidence via owning services only (unbundle):
 * - signatures → GET {UPSTREAM_ESIGNATURES}/signatures/:id/evidence-check
 * - certificates → GET {UPSTREAM_CERTIFICATES}/certificates/:serial/evidence-check
 * Consumers must not re-implement ADVANCED/RECOGNISED or ISSUED rules.
 */
async function resolveDiginamEvidence(input: {
  orgId: string;
  electronic_signature_id?: string;
  certificate_serial?: string;
  requesterRef?: string;
}): Promise<{ ok: true; evidence: Record<string, unknown> } | { ok: false; error: Record<string, unknown> }> {
  const headers: Record<string, string> = {
    'x-org-id': input.orgId,
    'x-requester-ref': input.requesterRef || 'pis-service',
  };
  if (input.electronic_signature_id) {
    try {
      const r = await serviceFetch(
        `${UPSTREAM_ESIGNATURES}/signatures/${input.electronic_signature_id}/evidence-check`,
        { headers },
      );
      const data = (await r.json()) as {
        ok?: boolean;
        evidence?: Record<string, unknown>;
        error?: string;
        [k: string]: unknown;
      };
      if (!r.ok || data.ok === false || data.error) {
        return { ok: false, error: data.error ? data : { error: 'diginam_signature_not_found' } };
      }
      return { ok: true, evidence: data.evidence || { electronic_signature_id: input.electronic_signature_id } };
    } catch (e: unknown) {
      return {
        ok: false,
        error: {
          error: 'diginam_esignature_upstream_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        },
      };
    }
  }
  if (input.certificate_serial) {
    try {
      const r = await serviceFetch(
        `${UPSTREAM_CERTIFICATES}/certificates/${input.certificate_serial}/evidence-check`,
        { headers },
      );
      const data = (await r.json()) as {
        ok?: boolean;
        evidence?: Record<string, unknown>;
        error?: string;
        [k: string]: unknown;
      };
      if (!r.ok || data.ok === false || data.error) {
        return { ok: false, error: data.error ? data : { error: 'diginam_certificate_not_found' } };
      }
      return { ok: true, evidence: data.evidence || { certificate_serial: input.certificate_serial } };
    } catch (e: unknown) {
      return {
        ok: false,
        error: {
          error: 'diginam_certificate_upstream_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        },
      };
    }
  }
  return {
    ok: false,
    error: {
      error: 'diginam_evidence_required',
      note: 'Set electronic_signature_id or certificate_serial when DIGINAM_EVIDENCE_REQUIRED=1',
    },
  };
}

function feeForPaymentType(paymentType: string): number {
  if (paymentType === 'INSTANT') return 0.5;
  if (paymentType === 'EnDo') return 1.25;
  if (paymentType === 'ON_US') return 0;
  if (paymentType === 'CARD') return 1.75;
  return 1.0; // EnCR default
}

async function recordPolicyEvaluation(input: {
  orgId: string;
  decision: string;
  subjectRef: string;
  reasonCodes: string[];
  quoteId?: string;
  paymentOrderId?: string;
  amount?: number;
}): Promise<'ok' | 'deny' | 'unavailable'> {
  try {
    const r = await serviceFetch(`${UPSTREAM_POLICY}/evaluations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': input.orgId },
      body: JSON.stringify({
        policy_name: 'sandbox.default.limits',
        policy_version: '2026.08.1',
        decision_code: input.decision,
        reason_codes: input.reasonCodes,
        subject_ref: input.subjectRef,
        quote_id: input.quoteId || null,
        payment_order_id: input.paymentOrderId || null,
        amount: input.amount,
      }),
    });
    if (!r.ok) return POLICY_FAIL_CLOSED ? 'unavailable' : 'ok';
    const data = (await r.json()) as { decision_code?: string };
    if (data.decision_code === 'DENY') return 'deny';
    return 'ok';
  } catch {
    return POLICY_FAIL_CLOSED ? 'unavailable' : 'ok';
  }
}

async function checkRegulatoryStatus(
  tppRef: string,
  simulateHeader?: string,
): Promise<{ status: string; [key: string]: unknown }> {
  const headers: Record<string, string> = {};
  if (simulateHeader) headers['x-simulate-regulatory-status'] = simulateHeader;
  const r = await serviceFetch(
    `${UPSTREAM_REGULATORY_STATUS}/checks/${tppRef}?requested_by_service=${SERVICE_NAME}`,
    { headers },
  );
  return (await r.json()) as { status: string };
}

async function logRegulatoryStatusCheck(
  orgId: string,
  tppRef: string,
  result: Record<string, unknown>,
  denied: boolean,
  simulated: boolean,
) {
  await recordAuditEvent({ orgId, eventType: 'REGULATORY_STATUS_CHECK', resourceType: 'oauth_client', resourceId: tppRef, payload: { ...result, denied, simulated_via_header: simulated } });
}

function economicsServiceCode(paymentType: string): string | null {
  if (paymentType === 'INSTANT') return 'INSTANT_P2P';
  if (paymentType === 'EnDo') return 'ENDO_HONOURED';
  return null;
}

async function recordEconomicsFeeCheck(input: {
  orgId: string;
  paymentType: string;
  fee: number;
  amount: number;
  quoteId: string;
}): Promise<'ok' | 'breach' | 'unavailable'> {
  const serviceCode = economicsServiceCode(input.paymentType);
  if (!serviceCode) return 'ok';
  try {
    const r = await serviceFetch(`${UPSTREAM_ECONOMICS}/fee-checks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': input.orgId },
      body: JSON.stringify({
        service_code: serviceCode,
        observed_fee: input.fee,
        amount_context: input.amount,
        currency_code: 'NAD',
        quote_id: input.quoteId,
        persist: true,
      }),
    });
    if (!r.ok) return ECONOMICS_FAIL_CLOSED ? 'unavailable' : 'ok';
    const data = (await r.json()) as { conformant?: boolean; error?: string };
    if (data.error) return ECONOMICS_FAIL_CLOSED ? 'unavailable' : 'ok';
    if (data.conformant === false) return 'breach';
    return 'ok';
  } catch {
    return ECONOMICS_FAIL_CLOSED ? 'unavailable' : 'ok';
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3023, role: 'PISP' };
  }

  @Post('quotes')
  async createQuote(
    @Body()
    body: {
      account_id: string;
      amount: number;
      currency_code?: string;
      creditor_name: string;
      creditor_account?: string;
      payment_type?: string;
      channel_code?: string;
    },
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
  ) {
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_PIS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_PIS };
    }
    let amountText = '0.00';
    try {
      amountText = fromMinor(toMinor(body.amount));
    } catch {
      return { error: 'invalid_quote_request' };
    }
    const amount = Number(amountText);
    if (!body.account_id || !body.creditor_name || compare(amountText, '0.00') <= 0) {
      return { error: 'invalid_quote_request' };
    }
    const paymentTypeRaw = body.payment_type || 'EnCR';
    const paymentType = paymentTypeRaw === 'NRTC' ? 'INSTANT' : paymentTypeRaw;
    if (!['ON_US', 'EnCR', 'EnDo', 'INSTANT', 'NRTC', 'CARD'].includes(paymentTypeRaw)) {
      return {
        error: 'unsupported_payment_type',
        supported: ['ON_US', 'EnCR', 'EnDo', 'INSTANT', 'NRTC', 'CARD'],
      };
    }
    const orgId = token.org_id || PLATFORM_OPERATOR_ORG_ID;
    const fee = feeForPaymentType(paymentType);
    const quoteId = randomUUID();
    const expiresAt = new Date(Date.now() + QUOTE_TTL_MS);
    const channel = body.channel_code || 'API';

    const policyResult = await recordPolicyEvaluation({
      orgId,
      decision: 'ALLOW',
      subjectRef: body.account_id,
      reasonCodes: ['QUOTE_PRESENTED'],
      quoteId,
      amount,
    });
    if (policyResult === 'deny') {
      return { error: 'policy_denied', policy_version: DEFAULT_POLICY_VERSION };
    }
    if (policyResult === 'unavailable') {
      return {
        error: 'policy_unavailable',
        note: 'POLICY_FAIL_CLOSED=true — quote blocked until policy-service recovers',
      };
    }

    await getPool().query(
      `INSERT INTO payment_quotes
         (id, org_id, consent_id, account_id, payment_type, channel_code,
          amount, fee_amount, currency_code, policy_version, status, expires_at,
          creditor_name, creditor_account, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'PRESENTED',$11,$12,$13,$14)`,
      [
        quoteId,
        orgId,
        token.consent_id || null,
        body.account_id,
        paymentType,
        channel,
        amountText,
        fromMinor(toMinor(fee)),
        body.currency_code || 'NAD',
        DEFAULT_POLICY_VERSION,
        expiresAt.toISOString(),
        body.creditor_name,
        body.creditor_account || null,
        JSON.stringify({ payment_type_raw: paymentTypeRaw, event: 'payment.quote.presented' }),
      ],
    );
    await writeQuoteStatusLog(orgId, quoteId, null, 'PRESENTED', 'quote_created');

    const econ = await recordEconomicsFeeCheck({
      orgId,
      paymentType,
      fee,
      amount,
      quoteId,
    });
    if (econ === 'breach' && ECONOMICS_FAIL_CLOSED) {
      return {
        error: 'fee_cap_breach',
        quote_id: quoteId,
        note: 'ECONOMICS_FAIL_CLOSED=true — PSD-10 catalogue breach (observation persisted)',
      };
    }
    if (econ === 'unavailable') {
      return {
        error: 'economics_unavailable',
        note: 'ECONOMICS_FAIL_CLOSED=true — economics-service unreachable',
      };
    }

    let channel_session_id: string | null = null;
    if (['USSD', 'AGENT', 'MOBILE', 'WEB'].includes(channel)) {
      try {
        const cs = await serviceFetch(`${UPSTREAM_CHANNEL}/sessions`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': orgId },
          body: JSON.stringify({
            channel_code: channel,
            customer_ref: body.account_id,
            quote_id: quoteId,
            agent_ref: channel === 'AGENT' ? 'sandbox_agent' : undefined,
          }),
        });
        if (cs.ok) {
          const cdata = (await cs.json()) as { id?: string };
          channel_session_id = cdata.id || null;
        }
      } catch {
        // channel-service optional during rollout
      }
    }

    return {
      quote_id: quoteId,
      status: 'PRESENTED',
      payment_type: paymentType,
      amount,
      fee_amount: fee,
      currency_code: body.currency_code || 'NAD',
      policy_version: DEFAULT_POLICY_VERSION,
      channel_code: channel,
      channel_session_id,
      expires_at: expiresAt.toISOString(),
      total_debit: add(amountText, fromMinor(toMinor(fee))),
      economics_fee_check: econ,
      note: 'Confirm within TTL via POST /pis/payments with quote_id',
    };
  }

  @Get('quotes/:id')
  async getQuote(@Param('id') id: string, @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string) {
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_PIS) && !hasScope(token.scope, SCOPE_PAYMENT_STATUS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_PIS };
    }
    const { rows } = await getPool().query(
      `SELECT id, account_id, payment_type, channel_code, amount, fee_amount, currency_code,
              policy_version, status, expires_at, payment_order_id, creditor_name, created_at
       FROM payment_quotes
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, token.org_id || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'quote_not_found' };
    const q = rows[0];
    return {
      quote_id: q.id,
      status: q.status,
      payment_type: q.payment_type,
      amount: Number(q.amount),
      fee_amount: Number(q.fee_amount),
      currency_code: q.currency_code,
      policy_version: q.policy_version,
      channel_code: q.channel_code,
      expires_at: q.expires_at,
      payment_order_id: q.payment_order_id,
      creditor_name: q.creditor_name,
      account_id: q.account_id,
      created_at: q.created_at,
    };
  }

  @Get('beneficiaries')
  async beneficiaries(@Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string) {
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_PIS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_PIS };
    }
    try {
      const r = await serviceFetch(
        `${UPSTREAM_SYNTHETIC}/merchants?institution_code=${encodeURIComponent(token.institution_code || '')}`,
        { headers: { 'x-org-id': token.org_id || PLATFORM_OPERATOR_ORG_ID } },
      );
      const data = (await r.json()) as {
        merchants?: Array<{ id: string; name: string; mcc?: string; metadata?: Record<string, unknown> }>;
      };
      const merchants = Array.isArray(data.merchants) ? data.merchants : [];
      return {
        institution: token.institution_code,
        beneficiaries: merchants.map((m) => ({
          id: m.id,
          name: m.name,
          mcc: m.mcc,
          account_number_masked:
            (m.metadata && String(m.metadata.account_number_masked || '')) ||
            `****${String(m.id).slice(-4)}`,
        })),
      };
    } catch (e: unknown) {
      return {
        error: 'upstream_unavailable',
        detail: e instanceof Error ? e.message : String(e),
      };
    }
  }

  @Post('payments')
  async makePayment(
    @Body()
    body: {
      quote_id: string;
      account_id?: string;
      amount?: number;
      currency_code?: string;
      creditor_name?: string;
      creditor_account?: string;
      payment_type?: string;
      description?: string;
      electronic_signature_id?: string;
      certificate_serial?: string;
    },
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
    @Headers('x-simulate-regulatory-status') simulateHeader?: string,
    @Headers('x-connection-mode') connectionMode?: string,
  ) {
    const mode = resolveConnectionMode(connectionMode, 'bank-simulator');
    if (!mode.ok) return { error: mode.error, detail: mode.detail, ...connectionStamp('bank-simulator') };
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_PIS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_PIS };
    }
    const orgForCheck = token.org_id || PLATFORM_OPERATOR_ORG_ID;
    if (token.oauth_client_id) {
      let regStatus: Record<string, unknown>;
      try {
        regStatus = await checkRegulatoryStatus(token.oauth_client_id, simulateHeader);
      } catch {
        regStatus = { status: 'NOT_REGISTERED', simulation_hint: 'regulatory-status-service unavailable' };
      }
      if (regStatus.status !== 'AUTHORISED') {
        await logRegulatoryStatusCheck(orgForCheck, token.oauth_client_id, regStatus, true, Boolean(simulateHeader));
        throw new HttpException(
          { error: 'TPP_NOT_AUTHORISED', status: regStatus.status, tpp_ref: token.oauth_client_id },
          HttpStatus.FORBIDDEN,
        );
      }
      await logRegulatoryStatusCheck(orgForCheck, token.oauth_client_id, regStatus, false, Boolean(simulateHeader));
    }
    if (!body.quote_id) {
      return {
        error: 'quote_id_required',
        note: 'Masterclass B1: POST /pis/quotes first, then confirm with quote_id',
      };
    }

    const orgId = token.org_id || PLATFORM_OPERATOR_ORG_ID;

    let diginamEvidence: Record<string, unknown> | null = null;
    if (DIGINAM_EVIDENCE_REQUIRED || body.electronic_signature_id || body.certificate_serial) {
      const resolved = await resolveDiginamEvidence({
        orgId,
        electronic_signature_id: body.electronic_signature_id,
        certificate_serial: body.certificate_serial,
      });
      if (!resolved.ok) {
        if (DIGINAM_EVIDENCE_REQUIRED) {
          throw new HttpException(resolved.error, HttpStatus.FORBIDDEN);
        }
        return resolved.error;
      }
      diginamEvidence = resolved.evidence;
    }

    const pool = getPool();
    const quoteRes = await pool.query(
      `SELECT id, account_id, payment_type, amount, fee_amount, currency_code, policy_version,
              status, expires_at, creditor_name, creditor_account
       FROM payment_quotes
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [body.quote_id, orgId],
    );
    if (quoteRes.rowCount === 0) return { error: 'quote_not_found' };
    const quote = quoteRes.rows[0];
    if (quote.status !== 'PRESENTED') {
      return { error: 'quote_not_confirmable', current_status: quote.status };
    }
    if (new Date(quote.expires_at).getTime() < Date.now()) {
      await pool.query(
        `UPDATE payment_quotes SET status = 'EXPIRED', updated_at = now() WHERE id = $1 AND org_id = $2`,
        [quote.id, orgId],
      );
      await writeQuoteStatusLog(orgId, quote.id, 'PRESENTED', 'EXPIRED', 'ttl_elapsed');
      return { error: 'quote_expired', quote_id: quote.id };
    }

    const amount = Number(quote.amount);
    const paymentType = String(quote.payment_type);
    const creditorName = String(quote.creditor_name);
    const accountId = String(quote.account_id);

    const paymentId = randomUUID();

    // CARD (PSD-4) — never Namclear/IPS; authorize via card-service only.
    if (paymentType === 'CARD') {
      try {
        const cr = await serviceFetch(`${UPSTREAM_CARD}/authorizations`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-org-id': orgId, 'idempotency-key': `pis-card-${paymentId}` },
          body: JSON.stringify({
            amount,
            currency_code: quote.currency_code || 'NAD',
            token_ref: String(quote.creditor_account || `tok_${accountId}`),
            presentment_code: 'CNP',
            merchant_ref: creditorName,
            merchant_country: 'NA',
            issuer_participant_code: token.institution_code,
            payment_order_id: paymentId,
          }),
        });
        const card = (await cr.json()) as Record<string, unknown>;
        const cardStatus = String(card.status || 'DECLINED');
        let status = 'REJECTED';
        if (cardStatus === 'APPROVED') status = 'ACCEPTED';
        else if (cardStatus === 'CHALLENGED') status = 'PENDING';
        else if (cardStatus === 'CAPTURED') status = 'COMPLETED';

        await pool.query(
          `INSERT INTO payment_orders
             (id, org_id, consent_id, payment_order_id, status, amount, currency_code, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            paymentId,
            orgId,
            token.consent_id,
            String(card.id || ''),
            status,
            amount,
            quote.currency_code || 'NAD',
            JSON.stringify({
              payment_type: 'CARD',
              rail: 'card',
              psd: 'PSD-4',
              account_id: accountId,
              quote_id: quote.id,
              fee_amount: quote.fee_amount,
              policy_version: quote.policy_version,
              card,
              diginam_evidence: diginamEvidence,
            }),
          ],
        );
        await writeStatusLog(orgId, paymentId, null, status, 'pis_card_authorization');
        if (status === 'ACCEPTED' || status === 'PENDING' || status === 'COMPLETED') {
          await pool.query(
            `UPDATE payment_quotes
             SET status = 'ACCEPTED', payment_order_id = $1, updated_at = now()
             WHERE id = $2 AND org_id = $3`,
            [paymentId, quote.id, orgId],
          );
          await writeQuoteStatusLog(orgId, quote.id, 'PRESENTED', 'ACCEPTED', 'card_confirmed');
        }
        return {
          payment_id: paymentId,
          quote_id: quote.id,
          status,
          payment_type: 'CARD',
          amount,
          fee_amount: Number(quote.fee_amount),
          policy_version: quote.policy_version,
          currency_code: quote.currency_code || 'NAD',
          card_authorization_id: card.id,
          card_status: cardStatus,
          card,
          diginam_evidence: diginamEvidence,
          note: 'Card rail via card-service — not Namclear/IPS',
        };
      } catch (e: unknown) {
        return {
          error: 'card_upstream_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        };
      }
    }

    const bankPaymentType =
      paymentType === 'INSTANT' ? 'NRTC' : paymentType === 'EnDo' ? 'EnCR' : paymentType;

    try {
      const r = await serviceFetch(`${UPSTREAM_BANK}/${token.institution_code}/payments`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-org-id': orgId,
        },
        body: JSON.stringify({
          account_id: accountId,
          amount,
          currency_code: quote.currency_code || 'NAD',
          creditor_name: creditorName,
          creditor_account: quote.creditor_account,
          payment_type: bankPaymentType === 'ON_US' ? 'ON_US' : bankPaymentType,
          description: body.description,
        }),
      });
      const upstream = (await r.json()) as Record<string, unknown>;

      if (!r.ok) {
        await pool.query(
          `INSERT INTO payment_orders
             (id, org_id, consent_id, payment_order_id, status, amount, currency_code, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            paymentId,
            orgId,
            token.consent_id,
            null,
            'REJECTED',
            amount,
            quote.currency_code || 'NAD',
            JSON.stringify({
              upstream,
              payment_type: paymentType,
              account_id: accountId,
              quote_id: quote.id,
            }),
          ],
        );
        await writeStatusLog(orgId, paymentId, null, 'REJECTED', 'upstream_rejected');
        return {
          payment_id: paymentId,
          quote_id: quote.id,
          status: 'REJECTED',
          upstream_status: r.status,
          detail: upstream,
        };
      }

      let clearing: Record<string, unknown> | null = null;
      let ips: Record<string, unknown> | null = null;
      let status = 'ACCEPTED';

      if (paymentType === 'EnCR' || paymentType === 'EnDo') {
        try {
          const cr = await serviceFetch(`${UPSTREAM_NAMCLEAR}/instructions`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-org-id': orgId, 'idempotency-key': `pis-ach-${paymentId}` },
            body: JSON.stringify({
              debtor_participant_code: token.institution_code,
              creditor_participant_code: 'BW',
              amount,
              currency_code: quote.currency_code || 'NAD',
              stream_code: paymentType === 'EnDo' ? 'EnDo' : 'EnCr',
              payment_order_id: paymentId,
              metadata: { creditor_name: creditorName, quote_id: quote.id },
            }),
          });
          clearing = (await cr.json()) as Record<string, unknown>;
          if (cr.ok && clearing.id) {
            const batch = await serviceFetch(`${UPSTREAM_NAMCLEAR}/batches/run`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', 'x-org-id': orgId },
              body: JSON.stringify({
                stream_code: paymentType === 'EnDo' ? 'EnDo' : 'EnCr',
              }),
            });
            const batchData = (await batch.json()) as Record<string, unknown>;
            clearing = { ...clearing, batch: batchData };
            status = batchData.niss_settlement_id ? 'COMPLETED' : 'ACCEPTED';
          }
        } catch (e: unknown) {
          clearing = {
            error: 'namclear_unavailable',
            detail: e instanceof Error ? e.message : String(e),
          };
        }
      } else if (paymentType === 'INSTANT') {
        try {
          const ir = await serviceFetch(`${UPSTREAM_IPS}/payments`, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-org-id': orgId,
              'idempotency-key': `pis-instant-${paymentId}`,
              authorization: auth || '',
            },
            body: JSON.stringify({
              debtor_participant_code: token.institution_code,
              creditor_participant_code: 'BW',
              amount,
              currency_code: quote.currency_code || 'NAD',
              use_case_code: 'P2P',
              payee_name: creditorName,
              payment_order_id: paymentId,
              account_id: accountId,
              run_cop: false,
            }),
          });
          ips = (await ir.json()) as Record<string, unknown>;
          status = ips.status === 'SETTLED' ? 'COMPLETED' : 'ACCEPTED';
        } catch (e: unknown) {
          ips = {
            error: 'ips_unavailable',
            detail: e instanceof Error ? e.message : String(e),
          };
        }
      }

      await pool.query(
        `INSERT INTO payment_orders
           (id, org_id, consent_id, payment_order_id, status, amount, currency_code, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          paymentId,
          orgId,
          token.consent_id,
          String(upstream.payment_ref || ''),
          status,
          amount,
          quote.currency_code || upstream.currency_code || 'NAD',
          JSON.stringify({
            upstream,
            payment_type: paymentType,
            account_id: accountId,
            creditor_name: creditorName,
            creditor_account: quote.creditor_account || null,
            quote_id: quote.id,
            fee_amount: quote.fee_amount,
            policy_version: quote.policy_version,
            clearing,
            ips,
            diginam_evidence: diginamEvidence,
          }),
        ],
      );
      await writeStatusLog(orgId, paymentId, null, status, 'pis_make_payment');
      await pool.query(
        `UPDATE payment_quotes
         SET status = 'ACCEPTED', payment_order_id = $1, updated_at = now()
         WHERE id = $2 AND org_id = $3`,
        [paymentId, quote.id, orgId],
      );
      await writeQuoteStatusLog(orgId, quote.id, 'PRESENTED', 'ACCEPTED', 'payment_confirmed');
      await recordPolicyEvaluation({
        orgId,
        decision: 'ALLOW',
        subjectRef: accountId,
        reasonCodes: ['PAYMENT_CONFIRMED_AGAINST_QUOTE'],
        quoteId: quote.id,
        paymentOrderId: paymentId,
      });
      return {
        payment_id: paymentId,
        quote_id: quote.id,
        status,
        payment_type: paymentType,
        amount,
        fee_amount: Number(quote.fee_amount),
        policy_version: quote.policy_version,
        currency_code: quote.currency_code || 'NAD',
        account_id: accountId,
        creditor_name: creditorName,
        bank_payment_ref: upstream.payment_ref,
        balance_after: upstream.balance_after,
        clearing,
        ips,
        diginam_evidence: diginamEvidence,
        ...mode.stamp,
      };
    } catch (e: unknown) {
      return {
        error: 'upstream_unavailable',
        detail: e instanceof Error ? e.message : String(e),
        ...connectionStamp('bank-simulator'),
      };
    }
  }

  @Get('payments/:id')
  async paymentStatus(@Param('id') id: string, @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string) {
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_PIS) && !hasScope(token.scope, SCOPE_PAYMENT_STATUS)) {
      return {
        error: 'insufficient_scope',
        required_scope: `${SCOPE_PIS} or ${SCOPE_PAYMENT_STATUS}`,
      };
    }
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, consent_id, payment_order_id, status, amount, currency_code, metadata, created_at
       FROM payment_orders
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, token.org_id || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) {
      return { error: 'payment_not_found' };
    }
    const row = rows[0];
    if (row.consent_id && row.consent_id !== token.consent_id) {
      return { error: 'payment_not_found' };
    }
    return {
      payment_id: row.id,
      status: row.status,
      amount: row.amount,
      currency_code: row.currency_code,
      bank_payment_ref: row.payment_order_id,
      created_at: row.created_at,
      metadata: row.metadata,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, {
  name: 'pis-service',
  port: 3023,
  requiredEnv: ['SANDBOX_SERVICE_TOKEN'],
  // OAuth resource server: third parties call with an access token, not a platform session (API.md §8).
  openRoutes: ['POST /quotes', 'GET /quotes/*', 'POST /payments', 'GET /payments/*', 'GET /beneficiaries'],
}).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
