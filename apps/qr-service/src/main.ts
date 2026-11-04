import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, Controller, Get, Post, Body, Param, Query, Headers, Module } from '@nestjs/common';
import { createHash, createPublicKey, generateKeyPairSync, randomUUID, sign as cryptoSign, verify as cryptoVerify } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * NAMQR sandbox — payloads, trust-checks (B7), orchestration writer for namqr_transactions.
 * Regulatory basis: NAMQR Code Standards (BoN, 09 May 2025) in mba-agent corpus.
 * Bank debit leg via UPSTREAM_BANK HTTP only — never direct bank_accounts SQL.
 */
import { buildNamqr, checkConformance, compareToStored, crc16 as crc16ccitt, expiryOf, keyLookupOf, parseTlv, signedPart, type Mandate, type NamqrParams } from './namqr';

const SERVICE_NAME = 'qr-service';
const PORT = Number(process.env.PORT) || 3014;
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

const CURRENCY_NUMERIC: Record<string, string> = { NAD: '516', ZAR: '710', USD: '840' };

type SandboxSigningKeys = { publicKey: string; privateKey: string; keyId: string };
let sandboxKeys: SandboxSigningKeys | null = null;

/** Annexure I: ECDSA P-256 with SHA-256. The sandbox plays the payee payment service provider and signs with this key. */
function getSandboxSigningKeys(): SandboxSigningKeys {
  if (sandboxKeys) return sandboxKeys;
  if (process.env.NAMQR_SANDBOX_PRIVATE_KEY && process.env.NAMQR_SANDBOX_PUBLIC_KEY) {
    sandboxKeys = {
      privateKey: process.env.NAMQR_SANDBOX_PRIVATE_KEY.replace(/\\n/g, '\n'),
      publicKey: process.env.NAMQR_SANDBOX_PUBLIC_KEY.replace(/\\n/g, '\n'),
      keyId: 'sandbox-env',
    };
    return sandboxKeys;
  }
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  sandboxKeys = {
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    keyId: 'sandbox-generated',
  };
  return sandboxKeys;
}

/** The signature is 64 raw bytes (r and s), base64, so it fits tag 66 (at most 99 characters). */
function signData(data: string): string {
  return cryptoSign('sha256', Buffer.from(data), { key: getSandboxSigningKeys().privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64');
}

function verifyData(data: string, signature: string, publicKeyPem: string): boolean {
  try {
    return cryptoVerify('sha256', Buffer.from(data), { key: publicKeyPem, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64'));
  } catch {
    return false;
  }
}

const fingerprintOf = (pem: string) => createHash('sha256').update(createPublicKey(pem).export({ type: 'spki', format: 'der' })).digest('hex');

/** Annexure I lookup: a merchant alias key (ListVAE) first, then the payment service provider key by org id (ListKeys), then the sandbox key when the code names no provider. */
async function findVerificationKeys(org: string, payload: string): Promise<string[]> {
  const { orgRef, alias } = keyLookupOf(payload);
  const keys: string[] = [];
  if (alias) {
    const r = await getPool().query(
      `SELECT public_key_pem FROM namqr_verified_address_entries WHERE org_id = $1 AND address_alias = $2 AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [org, alias],
    );
    keys.push(...r.rows.map((x) => String(x.public_key_pem)));
  }
  if (orgRef && orgRef !== '000000') {
    const r = await getPool().query(
      `SELECT public_key_pem FROM namqr_verified_address_entries WHERE org_id = $1 AND psp_org_ref = $2 AND address_alias IS NULL AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [org, orgRef],
    );
    keys.push(...r.rows.map((x) => String(x.public_key_pem)));
  }
  if (!orgRef) keys.push(getSandboxSigningKeys().publicKey);
  return keys;
}

/** The sandbox plays the payment system operator: ids below are simulated and say so. */
const SANDBOX_SYSTEM_ID = 'na.com.buffr.sandbox';

type PayloadBody = {
  amount?: string; currency_code?: string; payee_name?: string; payee_city?: string; signed?: boolean;
  presentment?: 'PAYEE' | 'PAYER'; rail?: 'EXISTING' | 'IPP'; ipp_alias?: string; org_ref?: string; merchant_id?: string; minimum_amount?: string;
  mcc?: string; atm?: boolean; online?: boolean; purpose?: string; transaction_ref?: string; postal_code?: string;
  tip?: NamqrParams['tip']; additional?: Record<string, string>; invoice?: NamqrParams['invoice']; language?: NamqrParams['language'];
  mandate?: Mandate; split?: string; expires_in_minutes?: number; transaction_type?: string;
};

function paramsFromBody(body: PayloadBody, tokenVaultId: string): NamqrParams {
  const rail = body.rail ?? (body.ipp_alias ? 'IPP' : 'EXISTING');
  const sim = (n: number) => String(Math.floor(264810000000 + Math.random() * n));
  const dynamic = Boolean(body.amount);
  return {
    presentment: body.presentment ?? 'PAYEE',
    rail,
    amount: body.amount,
    currencyNumeric: dynamic || body.currency_code ? CURRENCY_NUMERIC[body.currency_code || 'NAD'] || CURRENCY_NUMERIC.NAD : undefined,
    name: body.payee_name || 'Buffr Sandbox Merchant',
    city: body.payee_city || 'Windhoek',
    postalCode: body.postal_code,
    mcc: body.mcc,
    systemId: SANDBOX_SYSTEM_ID,
    pspId: rail === 'EXISTING' ? 'SANDBOX' : undefined,
    identifier: rail === 'EXISTING' ? sim(9999999) : undefined,
    ippAlias: body.ipp_alias,
    orgId: body.org_ref,
    merchantId: body.merchant_id,
    minimumAmount: body.minimum_amount,
    transactionRef: body.transaction_ref,
    tokenVaultId,
    atm: body.atm,
    online: body.online,
    purpose: body.purpose,
    tip: body.tip,
    additional: body.additional,
    invoice: body.invoice,
    language: body.language,
    expiresAt: dynamic ? new Date(Date.now() + (body.expires_in_minutes ?? 15) * 60_000) : undefined,
    createdAt: dynamic ? new Date() : undefined,
    txnType: body.transaction_type,
    mandate: body.mandate,
    split: body.split,
    signer: body.signed ? signData : undefined,
  };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      sandbox_mode: true,
      signed_qr: 'annex-i-rsa-sha256',
      note: 'NAMQR sandbox integration path — not the live BoN national operator',
    };
  }

  @Get('keys/sandbox-public')
  sandboxPublicKey() {
    const { publicKey, keyId } = getSandboxSigningKeys();
    return { key_id: keyId, public_key_pem: publicKey, algorithm: 'ECDSA-P256-SHA256' };
  }

  /** Manage VAE (Annexure I): register the public key of a merchant alias, or of a payment service provider when no alias is given. */
  @Post('verified-address-entries')
  async registerEntry(
    @Body() body: { psp_org_ref?: string; address_alias?: string; public_key_pem?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body.psp_org_ref || !/^\d{6,12}$/.test(body.psp_org_ref)) throw new BadRequestException('psp_org_ref_must_be_6_to_12_digits');
    if (body.address_alias && (!body.address_alias.includes('@') || body.address_alias.length > 50)) throw new BadRequestException('address_alias_must_contain_at_and_be_at_most_50_characters');
    let fingerprint: string;
    let algorithm: string;
    try {
      const key = createPublicKey(body.public_key_pem || '');
      if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') throw new Error('not_p256');
      fingerprint = fingerprintOf(body.public_key_pem as string);
      algorithm = 'ECDSA-P256-SHA256';
    } catch {
      throw new BadRequestException('public_key_pem_must_be_an_ecdsa_p256_public_key');
    }
    const id = randomUUID();
    const pool = getPool();
    try {
      await pool.query(
        `INSERT INTO namqr_verified_address_entries (id, org_id, psp_org_ref, address_alias, key_algorithm, public_key_pem, key_fingerprint, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE')`,
        [id, org, body.psp_org_ref, body.address_alias || null, algorithm, body.public_key_pem, fingerprint],
      );
    } catch (e) {
      if ((e as { code?: string }).code === '23505') throw new BadRequestException('an_active_entry_exists_for_this_provider_and_alias_revoke_it_first');
      throw e;
    }
    await pool.query(
      `INSERT INTO namqr_verified_address_entry_status_log (status_log_id, org_id, entry_id, old_status, new_status, reason) VALUES ($1,$2,$3,NULL,'ACTIVE','registered')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'ACTIVE', key_fingerprint: fingerprint };
  }

  /** List VAE / List Keys: an acquirer or issuer downloads the keys to cache. */
  @Get('verified-address-entries')
  async listEntries(@Query('alias') alias?: string, @Query('psp_org_ref') pspOrgRef?: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, psp_org_ref, address_alias, key_algorithm, key_fingerprint, public_key_pem, status, created_at
       FROM namqr_verified_address_entries
       WHERE org_id = $1 AND deleted_at IS NULL AND ($2::text IS NULL OR address_alias = $2) AND ($3::text IS NULL OR psp_org_ref = $3)
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, alias || null, pspOrgRef || null],
    );
    return { entries: rows };
  }

  @Post('verified-address-entries/:id/revoke')
  async revokeEntry(@Param('id') id: string, @Body() body: { reason?: string }, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body.reason) throw new BadRequestException('reason_required');
    const pool = getPool();
    const r = await pool.query(
      `UPDATE namqr_verified_address_entries SET status = 'REVOKED' WHERE id = $1 AND org_id = $2 AND status = 'ACTIVE' AND deleted_at IS NULL RETURNING id`,
      [id, org],
    );
    if (r.rowCount === 0) throw new BadRequestException('active_entry_not_found');
    await pool.query(
      `INSERT INTO namqr_verified_address_entry_status_log (status_log_id, org_id, entry_id, old_status, new_status, reason) VALUES ($1,$2,$3,'ACTIVE','REVOKED',$4)`,
      [randomUUID(), org, id, body.reason],
    );
    return { id, status: 'REVOKED' };
  }

  @Post('payloads')
  async generate(@Body() body: PayloadBody, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const currencyCode = body.currency_code || 'NAD';
    const id = randomUUID();
    const metadata: Record<string, unknown> = {
      payee_name: body.payee_name || null,
      payee_city: body.payee_city || null,
      presentment: body.presentment ?? 'PAYEE',
    };
    if (body.signed) {
      metadata.signed = true;
      metadata.signing_key_id = getSandboxSigningKeys().keyId;
      metadata.annex = 'I';
    }
    let tlvPayload = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const tokenVaultId = String(Math.floor(10000000 + Math.random() * 89999999));
      try {
        tlvPayload = buildNamqr(paramsFromBody(body, tokenVaultId));
      } catch (e) {
        throw new BadRequestException((e as Error).message);
      }
      const findings = checkConformance(tlvPayload);
      if (findings.length) throw new BadRequestException({ error: 'payload_not_conformant', findings });
      try {
        await pool.query(
          `INSERT INTO namqr_payloads (id, org_id, amount, currency_code, tlv_payload, status, metadata, token_vault_ref)
           VALUES ($1, $2, $3, $4, $5, 'GENERATED', $6, $7)`,
          [id, org, body.amount || null, currencyCode, tlvPayload, JSON.stringify(metadata), tokenVaultId],
        );
        break;
      } catch (e) {
        if ((e as { code?: string }).code !== '23505' || attempt === 4) throw e;
      }
    }
    return {
      id,
      status: 'GENERATED',
      currency_code: currencyCode,
      amount: body.amount || null,
      tlv_payload: tlvPayload,
      signed: Boolean(body.signed),
    };
  }

  @Get('payloads/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT * FROM namqr_payloads WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) {
      return { error: 'payload_not_found' };
    }
    return rows[0];
  }

  /** Token Vault check (NAMQR v5.0, 6.4.2): the scanned parameters must equal those stored at generation, and the code must not be expired. */
  @Post('vault/validations')
  async vaultValidate(@Body() body: { tlv_payload?: string }, @Headers('x-org-id') orgId?: string) {
    const scanned = body.tlv_payload || '';
    const vaultId = parseTlv(scanned)?.find((o) => o.tag === '65')?.value;
    if (!vaultId) return { valid: false, reasons: ['TOKEN_VAULT_ID_MISSING'] };
    const { rows } = await getPool().query(
      `SELECT tlv_payload FROM namqr_payloads WHERE org_id = $1 AND token_vault_ref = $2 AND deleted_at IS NULL`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, vaultId],
    );
    if (rows.length === 0) return { valid: false, reasons: ['TOKEN_VAULT_ID_UNKNOWN'] };
    const stored = String(rows[0].tlv_payload);
    const reasons = compareToStored(scanned, stored).map((t) => `TAG_${t}_DIFFERS`);
    const expiry = expiryOf(stored);
    if (expiry && expiry.getTime() < Date.now()) reasons.push('EXPIRED');
    return { valid: reasons.length === 0, reasons };
  }

  /** B7 — trust chain before orchestration (structure + CRC + Annex I signature when present). */
  @Post('trust-checks')
  async trustCheck(
    @Body()
    body: {
      tlv_payload?: string;
      payload_id?: string;
      merchant_ref?: string;
      amount?: number;
      currency_code?: string;
      qr_mode_code?: string;
      presentment_code?: string;
      freshness_seconds?: number;
      require_signature?: boolean;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    let tlv = body.tlv_payload || '';
    if (!tlv && body.payload_id) {
      const { rows } = await pool.query(
        `SELECT tlv_payload, metadata FROM namqr_payloads WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
        [body.payload_id, org],
      );
      if (rows.length === 0) return { error: 'payload_not_found' };
      tlv = String(rows[0].tlv_payload);
    }
    if (!tlv) return { error: 'tlv_payload_or_payload_id_required' };

    const checks: Array<{ code: string; passed: boolean; detail?: string }> = [];
    const structureOk = tlv.startsWith('000201') && tlv.includes('6304') && tlv.length >= 20;
    checks.push({ code: 'STRUCTURE', passed: structureOk });

    if (structureOk) {
      const crcIdx = tlv.lastIndexOf('6304');
      const withoutCrcValue = tlv.slice(0, crcIdx + 4);
      const provided = tlv.slice(crcIdx + 4, crcIdx + 8).toUpperCase();
      const expected = crc16ccitt(withoutCrcValue);
      const crcOk = provided === expected;
      checks.push({
        code: 'CRC',
        passed: crcOk,
        detail: crcOk ? undefined : `expected_${expected}`,
      });
    } else {
      checks.push({ code: 'CRC', passed: false, detail: 'skipped_bad_structure' });
    }

    const conformance = checkConformance(tlv).filter((x) => x.code !== 'CRC_MISMATCH' && x.code !== 'CRC_POSITION');
    checks.push({ code: 'NAMQR_TAGS', passed: conformance.length === 0, detail: conformance.length ? conformance.map((x) => x.code).join(',') : undefined });

    const signed = signedPart(tlv);
    if (signed) {
      const keys = await findVerificationKeys(org, tlv);
      const sigOk = keys.some((k) => verifyData(signed.data, signed.signature, k));
      checks.push({ code: 'SIGNATURE', passed: sigOk, detail: sigOk ? 'annex_i_verified' : keys.length ? 'qr_is_tampered_or_corrupt' : 'no_verification_key_found' });
    } else if (body.require_signature) {
      checks.push({ code: 'SIGNATURE', passed: false, detail: 'signature_required' });
    } else {
      checks.push({ code: 'SIGNATURE', passed: true, detail: 'source_of_qr_could_not_be_verified_passcode_required' });
    }

    const freshnessSec = body.freshness_seconds ?? 300;
    const freshnessExpires = new Date(Date.now() + freshnessSec * 1000);
    checks.push({ code: 'FRESHNESS', passed: true, detail: `window_${freshnessSec}s` });

    const merchantOk = Boolean(body.merchant_ref || body.payload_id);
    checks.push({
      code: 'MERCHANT_IDENTITY',
      passed: merchantOk,
      detail: merchantOk ? undefined : 'merchant_ref_missing',
    });

    const failed = checks.filter((c) => !c.passed);
    const status = failed.length === 0 ? 'PASSED' : 'FAILED';
    const id = randomUUID();
    await pool.query(
      `INSERT INTO namqr_trust_checks
         (id, org_id, payload_id, presentment_code, qr_mode_code, status, checks,
          merchant_ref, amount, currency_code, freshness_expires_at, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        id,
        org,
        body.payload_id || null,
        body.presentment_code || 'PAYEE_PRESENTED',
        body.qr_mode_code || 'STATIC',
        status,
        JSON.stringify(checks),
        body.merchant_ref || null,
        body.amount ?? null,
        body.currency_code || 'NAD',
        freshnessExpires.toISOString(),
        JSON.stringify({}),
      ],
    );
    await pool.query(
      `INSERT INTO namqr_trust_check_status_log
         (status_log_id, org_id, trust_check_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,$4,'trust_check')`,
      [randomUUID(), org, id, status],
    );
    return {
      id,
      status,
      checks,
      freshness_expires_at: freshnessExpires.toISOString(),
      note: status === 'PASSED' ? 'Safe to present to orchestration' : 'Do not execute payment',
    };
  }

  @Get('trust-checks/:id')
  async getTrustCheck(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, payload_id, presentment_code, qr_mode_code, status, checks, merchant_ref,
              amount, currency_code, freshness_expires_at, created_at
       FROM namqr_trust_checks
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'trust_check_not_found' };
    return rows[0];
  }

  /**
   * Orchestration after trust-check PASSED (NAMQR Code Standards §4.3 steps 11–17 sandbox stand-in).
   * Writes namqr_transactions; bank debit via HTTP to bank-simulator-service.
   */
  @Post('transactions')
  async createTransaction(
    @Body()
    body: {
      trust_check_id: string;
      account_id: string;
      institution_code: string;
      amount: number;
      currency_code?: string;
      payload_id?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const amount = Number(body.amount);
    if (
      !body.trust_check_id ||
      !body.account_id ||
      !body.institution_code ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return { error: 'invalid_namqr_transaction' };
    }

    const trust = await pool.query(
      `SELECT id, status, freshness_expires_at, payload_id, amount, currency_code, presentment_code
       FROM namqr_trust_checks
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [body.trust_check_id, org],
    );
    if (trust.rowCount === 0) return { error: 'trust_check_not_found' };
    const tc = trust.rows[0];
    if (tc.status !== 'PASSED') {
      return { error: 'trust_check_not_passed', status: tc.status };
    }
    if (tc.freshness_expires_at && new Date(tc.freshness_expires_at) < new Date()) {
      return { error: 'trust_check_stale', freshness_expires_at: tc.freshness_expires_at };
    }

    const currency = body.currency_code || tc.currency_code || 'NAD';
    const id = randomUUID();
    await pool.query(
      `INSERT INTO namqr_transactions
         (id, org_id, account_id, amount, currency_code, payload, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')`,
      [
        id,
        org,
        body.account_id,
        amount,
        currency,
        JSON.stringify({
          trust_check_id: body.trust_check_id,
          payload_id: body.payload_id || tc.payload_id || null,
          presentment_code: tc.presentment_code,
          institution_code: body.institution_code,
        }),
      ],
    );
    await pool.query(
      `INSERT INTO namqr_transaction_status_log
         (status_log_id, org_id, namqr_transaction_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PENDING', 'orchestrate_start')`,
      [randomUUID(), org, id],
    );

    let bankTransactionId: string | null = null;
    try {
      const r = await serviceFetch(
        `${UPSTREAM_BANK}/${body.institution_code}/accounts/${body.account_id}/transactions`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-org-id': org,
          },
          body: JSON.stringify({
            amount,
            currency_code: currency,
            direction: 'DEBIT',
            status: 'POSTED',
            description: `NAMQR ${body.trust_check_id.slice(0, 8)}`,
            metadata: { namqr_transaction_id: id, trust_check_id: body.trust_check_id },
          }),
        },
      );
      const data = (await r.json()) as { id?: string; error?: string };
      if (!r.ok || data.error) {
        await pool.query(
          `UPDATE namqr_transactions SET status = 'FAILED' WHERE id = $1 AND org_id = $2`,
          [id, org],
        );
        await pool.query(
          `INSERT INTO namqr_transaction_status_log
             (status_log_id, org_id, namqr_transaction_id, old_status, new_status, reason)
           VALUES ($1, $2, $3, 'PENDING', 'FAILED', $4)`,
          [randomUUID(), org, id, data.error || `bank_http_${r.status}`],
        );
        return {
          id,
          status: 'FAILED',
          trust_check_id: body.trust_check_id,
          error: 'bank_leg_failed',
          detail: data.error || `http_${r.status}`,
        };
      }
      bankTransactionId = data.id || null;
    } catch (e: unknown) {
      await pool.query(
        `UPDATE namqr_transactions SET status = 'FAILED' WHERE id = $1 AND org_id = $2`,
        [id, org],
      );
      await pool.query(
        `INSERT INTO namqr_transaction_status_log
           (status_log_id, org_id, namqr_transaction_id, old_status, new_status, reason)
         VALUES ($1, $2, $3, 'PENDING', 'FAILED', $4)`,
        [randomUUID(), org, id, e instanceof Error ? e.message : String(e)],
      );
      return {
        id,
        status: 'FAILED',
        trust_check_id: body.trust_check_id,
        error: 'bank_upstream_unavailable',
      };
    }

    await pool.query(
      `UPDATE namqr_transactions SET status = 'POSTED',
         payload = payload || $3::jsonb
       WHERE id = $1 AND org_id = $2`,
      [id, org, JSON.stringify({ bank_transaction_id: bankTransactionId })],
    );
    await pool.query(
      `INSERT INTO namqr_transaction_status_log
         (status_log_id, org_id, namqr_transaction_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'PENDING', 'POSTED', 'bank_leg_accepted')`,
      [randomUUID(), org, id],
    );

    return {
      id,
      status: 'POSTED',
      trust_check_id: body.trust_check_id,
      bank_transaction_id: bankTransactionId,
      amount,
      currency_code: currency,
    };
  }

  @Get('transactions')
  async listTransactions(
    @Headers('x-org-id') orgId?: string,
    @Query('limit') limitParam?: string,
  ) {
    const n = Math.min(Number(limitParam || 25) || 25, 100);
    const { rows } = await getPool().query(
      `SELECT id, account_id, amount, currency_code, status, payload, created_at
       FROM namqr_transactions
       WHERE org_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, n],
    );
    return { transactions: rows };
  }

  @Get('transactions/:id')
  async getTransaction(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, account_id, amount, currency_code, status, payload, created_at
       FROM namqr_transactions
       WHERE id = $1 AND org_id = $2`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'namqr_transaction_not_found' };
    return rows[0];
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('qr-service');

async function bootstrap() {
  enforceBootGuard('qr-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'qr-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
