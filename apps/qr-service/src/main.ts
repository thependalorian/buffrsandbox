import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Query, Headers, Module } from '@nestjs/common';
import { createSign, createVerify, generateKeyPairSync, randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * NAMQR sandbox — payloads, trust-checks (B7), orchestration writer for namqr_transactions.
 * Regulatory basis: NAMQR Code Standards (BoN, 09 May 2025) in mba-agent corpus.
 * Bank debit leg via UPSTREAM_BANK HTTP only — never direct bank_accounts SQL.
 */
import { buildPayeePresented, checkConformance, compareToStored, crc16 as crc16ccitt, expiryOf, parseTlv } from './namqr';

const SERVICE_NAME = 'qr-service';
const PORT = Number(process.env.PORT) || 3014;
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

const CURRENCY_NUMERIC: Record<string, string> = { NAD: '516', ZAR: '710', USD: '840' };

type SandboxSigningKeys = { publicKey: string; privateKey: string; keyId: string };
let sandboxKeys: SandboxSigningKeys | null = null;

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
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  sandboxKeys = {
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    keyId: 'sandbox-generated',
  };
  return sandboxKeys;
}

function signTlvPayload(tlv: string): { signature: string; keyId: string } {
  const { privateKey, keyId } = getSandboxSigningKeys();
  const sign = createSign('RSA-SHA256');
  sign.update(tlv);
  return { signature: sign.sign(privateKey, 'base64'), keyId };
}

function verifyTlvSignature(tlv: string, signature: string): boolean {
  const { publicKey } = getSandboxSigningKeys();
  const verify = createVerify('RSA-SHA256');
  verify.update(tlv);
  return verify.verify(publicKey, signature, 'base64');
}

/** The sandbox plays the payment system operator: ids below are simulated and say so. */
const SANDBOX_SYSTEM_ID = 'na.com.buffr.sandbox';

function buildNamqrPayload(params: { amount?: string; currencyCode: string; payeeName: string; payeeCity: string; tokenVaultId: string }): string {
  return buildPayeePresented({
    amount: params.amount,
    currencyNumeric: CURRENCY_NUMERIC[params.currencyCode] || CURRENCY_NUMERIC.NAD,
    payeeName: params.payeeName,
    payeeCity: params.payeeCity,
    systemId: SANDBOX_SYSTEM_ID,
    payeePspId: 'SANDBOX',
    payeeIdentifier: String(Math.floor(264810000000 + Math.random() * 9999999)),
    tokenVaultId: params.tokenVaultId,
    expiresAt: params.amount ? new Date(Date.now() + 15 * 60_000) : undefined,
  });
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
    return { key_id: keyId, public_key_pem: publicKey, algorithm: 'RSA-SHA256' };
  }

  @Post('payloads')
  async generate(
    @Body()
    body: {
      amount?: string;
      currency_code?: string;
      payee_name?: string;
      payee_city?: string;
      signed?: boolean;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const currencyCode = body.currency_code || 'NAD';
    const id = randomUUID();
    const metadata: Record<string, unknown> = {
      payee_name: body.payee_name || null,
      payee_city: body.payee_city || null,
    };
    let tlvPayload = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const tokenVaultId = String(Math.floor(10000000 + Math.random() * 89999999));
      tlvPayload = buildNamqrPayload({
        amount: body.amount,
        currencyCode,
        payeeName: body.payee_name || 'Buffr Sandbox Merchant',
        payeeCity: body.payee_city || 'Windhoek',
        tokenVaultId,
      });
      if (body.signed) {
        const { signature, keyId } = signTlvPayload(tlvPayload);
        metadata.signed = true;
        metadata.signature_base64 = signature;
        metadata.signing_key_id = keyId;
        metadata.annex = 'I';
      }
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
      signature_base64: metadata.signature_base64 || null,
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
    let signature: string | null = null;
    if (!tlv && body.payload_id) {
      const { rows } = await pool.query(
        `SELECT tlv_payload, metadata FROM namqr_payloads WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
        [body.payload_id, org],
      );
      if (rows.length === 0) return { error: 'payload_not_found' };
      tlv = String(rows[0].tlv_payload);
      const meta = rows[0].metadata as Record<string, unknown> | null;
      if (meta?.signature_base64 && typeof meta.signature_base64 === 'string') {
        signature = meta.signature_base64;
      }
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

    if (signature) {
      const sigOk = verifyTlvSignature(tlv, signature);
      checks.push({
        code: 'SIGNATURE',
        passed: sigOk,
        detail: sigOk ? 'annex_i_verified' : 'signature_invalid',
      });
    } else if (body.require_signature) {
      checks.push({ code: 'SIGNATURE', passed: false, detail: 'signature_required' });
    } else {
      checks.push({ code: 'SIGNATURE', passed: true, detail: 'unsigned_payload_ok' });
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

async function bootstrap() {
  enforceBootGuard('qr-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
