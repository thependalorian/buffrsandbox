import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { add, compare, fromMinor, isNegative, sub, toMinor } from '@buffrsandbox/money';

/**
 * E-money + trust segregation — B4 / PSD-3 (sandbox). Owns emoney_*.
 * Wallet liabilities must track safeguarded trust float. Soft-calls ledger-service.
 * Never auto-licence an e-money issuer.
 */
const SERVICE_NAME = 'emoney-service';
const PORT = Number(process.env.PORT) || 3035;
const UPSTREAM_LEDGER = process.env.UPSTREAM_LEDGER || 'http://127.0.0.1:3030';
const UPSTREAM_POLICY = process.env.UPSTREAM_POLICY || 'http://127.0.0.1:3033';

const TIER_LIMITS: Record<string, { per_txn: number; daily: number }> = {
  TIER_1: { per_txn: 5000, daily: 20000 },
  TIER_2: { per_txn: 25000, daily: 100000 },
  TIER_3: { per_txn: 50000, daily: 200000 },
};


async function softLedgerJournal(orgId: string, input: {
  idempotency_key: string;
  description: string;
  source_id: string;
  debit_code: string;
  credit_code: string;
  amount: string;
}) {
  try {
    const r = await serviceFetch(`${UPSTREAM_LEDGER}/journals`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId },
      body: JSON.stringify({
        idempotency_key: input.idempotency_key,
        description: input.description,
        source_type: 'EMONEY',
        source_id: input.source_id,
        postings: [
          { account_code: input.debit_code, direction: 'DEBIT', amount: input.amount },
          { account_code: input.credit_code, direction: 'CREDIT', amount: input.amount },
        ],
      }),
    });
    if (!r.ok) return null;
    const data = (await r.json()) as { id?: string };
    return data.id || null;
  } catch {
    return null;
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      role: 'EMONEY_ISSUER_SANDBOX',
      psd: 'PSD-3',
      note: 'Sandbox stand-in — not a BoN e-money issuer licence',
    };
  }

  @Get('trust-accounts')
  async listTrust(@Headers('x-org-id') orgIdHdr?: string) {
    const { rows } = await getPool().query(
      `SELECT id, account_code, display_name, trust_kind_code, currency_code, balance
       FROM emoney_trust_accounts
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY account_code`,
      [orgIdHdr || PLATFORM_OPERATOR_ORG_ID],
    );
    return { trust_accounts: rows };
  }

  @Post('wallets')
  async createWallet(
    @Body()
    body: {
      customer_ref: string;
      tier_code?: string;
      trust_account_id?: string;
      currency_code?: string;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    if (!body.customer_ref) return { error: 'customer_ref_required' };
    const tier = body.tier_code || 'TIER_1';
    if (!TIER_LIMITS[tier]) return { error: 'invalid_tier_code', allowed: Object.keys(TIER_LIMITS) };
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();

    let trustId = body.trust_account_id;
    if (!trustId) {
      const t = await pool.query(
        `SELECT id FROM emoney_trust_accounts
         WHERE org_id = $1 AND trust_kind_code = 'SAFEGUARDED' AND deleted_at IS NULL
         ORDER BY created_at LIMIT 1`,
        [org],
      );
      if (t.rows.length === 0) return { error: 'safeguarded_trust_account_missing' };
      trustId = t.rows[0].id;
    }

    const id = randomUUID();
    await pool.query(
      `INSERT INTO emoney_wallets
         (id, org_id, trust_account_id, customer_ref, tier_code, status, currency_code, balance)
       VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6,0)`,
      [id, org, trustId, body.customer_ref, tier, body.currency_code || 'NAD'],
    );
    await pool.query(
      `INSERT INTO emoney_wallet_status_log
         (status_log_id, org_id, wallet_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'ACTIVE','created')`,
      [randomUUID(), org, id],
    );
    return {
      id,
      status: 'ACTIVE',
      tier_code: tier,
      trust_account_id: trustId,
      limits: TIER_LIMITS[tier],
      note: 'HITL / licensing outside this API — never auto-licence',
    };
  }

  @Get('wallets/:id')
  async getWallet(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, trust_account_id, customer_ref, tier_code, status, currency_code, balance,
              policy_version, created_at
       FROM emoney_wallets WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'wallet_not_found' };
    return { ...rows[0], limits: TIER_LIMITS[String(rows[0].tier_code)] || null };
  }

  @Post('wallets/:id/movements')
  async move(
    @Param('id') walletId: string,
    @Body()
    body: {
      kind_code: string;
      amount: number;
      idempotency_key: string;
      agent_ref?: string;
      counterpart_wallet_id?: string;
      currency_code?: string;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    const kinds = ['ISSUE', 'REDEEM', 'TRANSFER', 'AGENT_CASH_IN', 'AGENT_CASH_OUT'];
    if (!body.kind_code || !kinds.includes(body.kind_code)) {
      return { error: 'invalid_kind_code', allowed: kinds };
    }
    let amount: string;
    try {
      amount = fromMinor(toMinor(body.amount));
    } catch {
      return { error: 'idempotency_key_and_positive_amount_required' };
    }
    if (!body.idempotency_key || compare(amount, '0.00') <= 0) {
      return { error: 'idempotency_key_and_positive_amount_required' };
    }
    if (
      (body.kind_code === 'AGENT_CASH_IN' || body.kind_code === 'AGENT_CASH_OUT') &&
      !body.agent_ref
    ) {
      return { error: 'agent_ref_required_for_agent_ops' };
    }
    if (body.kind_code === 'TRANSFER' && !body.counterpart_wallet_id) {
      return { error: 'counterpart_wallet_id_required_for_transfer' };
    }

    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();

    const existing = await pool.query(
      `SELECT id, balance_after FROM emoney_movements
       WHERE org_id = $1 AND idempotency_key = $2`,
      [org, body.idempotency_key],
    );
    if (existing.rows.length > 0) {
      return { id: existing.rows[0].id, idempotent: true, balance_after: existing.rows[0].balance_after };
    }

    const w = await pool.query(
      `SELECT id, status, tier_code, balance, trust_account_id, currency_code
       FROM emoney_wallets WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [walletId, org],
    );
    if (w.rows.length === 0) return { error: 'wallet_not_found' };
    const wallet = w.rows[0];
    if (wallet.status !== 'ACTIVE') return { error: 'wallet_not_active', status: wallet.status };

    const limits = TIER_LIMITS[String(wallet.tier_code)] || TIER_LIMITS.TIER_1;
    if (compare(amount, String(limits.per_txn)) > 0) {
      return { error: 'per_txn_limit_exceeded', limit: limits.per_txn };
    }

    try {
      await serviceFetch(`${UPSTREAM_POLICY}/evaluations`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': org },
        body: JSON.stringify({
          policy_name: 'sandbox.default.limits',
          policy_version: '2026.08.1',
          subject_ref: walletId,
          amount,
          decision_code: compare(amount, String(limits.per_txn)) > 0 ? 'DENY' : 'ALLOW',
          reason_codes: ['EMONEY_TIER_ENVELOPE'],
        }),
      });
    } catch {
      // optional
    }

    const creditKinds = ['ISSUE', 'AGENT_CASH_IN'];
    const debitKinds = ['REDEEM', 'AGENT_CASH_OUT'];
    let bal = fromMinor(toMinor(wallet.balance));
    // Signed change to the trust float: positive adds, negative removes, '0.00' leaves it.
    let trustDelta = '0.00';

    if (creditKinds.includes(body.kind_code)) {
      bal = add(bal, amount);
      trustDelta = amount;
    } else if (debitKinds.includes(body.kind_code)) {
      if (compare(bal, amount) < 0) return { error: 'insufficient_wallet_balance' };
      bal = sub(bal, amount);
      trustDelta = sub('0.00', amount);
    } else if (body.kind_code === 'TRANSFER') {
      if (compare(bal, amount) < 0) return { error: 'insufficient_wallet_balance' };
      const c = await pool.query(
        `SELECT id, status, balance, trust_account_id
         FROM emoney_wallets WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
        [body.counterpart_wallet_id, org],
      );
      if (c.rows.length === 0) return { error: 'counterpart_wallet_not_found' };
      if (c.rows[0].status !== 'ACTIVE') return { error: 'counterpart_wallet_not_active' };
      if (c.rows[0].trust_account_id !== wallet.trust_account_id) {
        return { error: 'transfer_requires_same_trust_account' };
      }
      bal = sub(bal, amount);
      const counterpartBal = add(c.rows[0].balance, amount);
      await pool.query(
        `UPDATE emoney_wallets SET balance = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
        [counterpartBal, body.counterpart_wallet_id, org],
      );
      const cMoveId = randomUUID();
      await pool.query(
        `INSERT INTO emoney_movements
           (id, org_id, wallet_id, kind_code, amount, currency_code, balance_after,
            counterpart_wallet_id, idempotency_key, metadata)
         VALUES ($1,$2,$3,'TRANSFER',$4,$5,$6,$7,$8,$9)`,
        [
          cMoveId,
          org,
          body.counterpart_wallet_id,
          amount,
          body.currency_code || wallet.currency_code,
          counterpartBal,
          walletId,
          `${body.idempotency_key}:credit`,
          JSON.stringify({ direction: 'credit' }),
        ],
      );
      trustDelta = '0.00';
    }

    let trustBalanceAfter: string | null = null;
    if (compare(trustDelta, '0.00') !== 0) {
      const trust = await pool.query(
        `SELECT balance FROM emoney_trust_accounts WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
        [wallet.trust_account_id, org],
      );
      if (trust.rows.length === 0) return { error: 'trust_account_not_found' };
      trustBalanceAfter = add(trust.rows[0].balance, trustDelta);
      if (isNegative(trustBalanceAfter)) return { error: 'trust_float_would_go_negative' };
      await pool.query(
        `UPDATE emoney_trust_accounts SET balance = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
        [trustBalanceAfter, wallet.trust_account_id, org],
      );
    }

    await pool.query(
      `UPDATE emoney_wallets SET balance = $1, updated_at = now() WHERE id = $2 AND org_id = $3`,
      [bal, walletId, org],
    );

    const moveId = randomUUID();
    let ledgerJournalId: string | null = null;
    if (body.kind_code === 'ISSUE' || body.kind_code === 'AGENT_CASH_IN') {
      ledgerJournalId = await softLedgerJournal(org, {
        idempotency_key: `emoney:${body.idempotency_key}`,
        description: `E-money ${body.kind_code}`,
        source_id: moveId,
        debit_code: '1000.CASH',
        credit_code: '2000.CUSTOMER',
        amount,
      });
    } else if (body.kind_code === 'REDEEM' || body.kind_code === 'AGENT_CASH_OUT') {
      ledgerJournalId = await softLedgerJournal(org, {
        idempotency_key: `emoney:${body.idempotency_key}`,
        description: `E-money ${body.kind_code}`,
        source_id: moveId,
        debit_code: '2000.CUSTOMER',
        credit_code: '1000.CASH',
        amount,
      });
    }

    await pool.query(
      `INSERT INTO emoney_movements
         (id, org_id, wallet_id, kind_code, amount, currency_code, balance_after,
          trust_balance_after, agent_ref, counterpart_wallet_id, ledger_journal_id,
          idempotency_key, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        moveId,
        org,
        walletId,
        body.kind_code,
        amount,
        body.currency_code || wallet.currency_code,
        bal,
        trustBalanceAfter,
        body.agent_ref || null,
        body.counterpart_wallet_id || null,
        ledgerJournalId,
        body.idempotency_key,
        JSON.stringify({}),
      ],
    );

    return {
      id: moveId,
      wallet_id: walletId,
      kind_code: body.kind_code,
      amount,
      balance_after: bal,
      trust_balance_after: trustBalanceAfter,
      ledger_journal_id: ledgerJournalId,
    };
  }

  @Post('float-reconciliations')
  async floatRecon(
    @Body() body: { trust_account_id?: string },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    let trustId = body.trust_account_id;
    if (!trustId) {
      const t = await pool.query(
        `SELECT id FROM emoney_trust_accounts
         WHERE org_id = $1 AND trust_kind_code = 'SAFEGUARDED' AND deleted_at IS NULL
         LIMIT 1`,
        [org],
      );
      if (t.rows.length === 0) return { error: 'safeguarded_trust_account_missing' };
      trustId = t.rows[0].id;
    }
    const trust = await pool.query(
      `SELECT balance, currency_code FROM emoney_trust_accounts
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [trustId, org],
    );
    if (trust.rows.length === 0) return { error: 'trust_account_not_found' };
    const liabilities = await pool.query(
      `SELECT COALESCE(SUM(balance), 0) AS total
       FROM emoney_wallets
       WHERE org_id = $1 AND trust_account_id = $2 AND deleted_at IS NULL AND status <> 'CLOSED'`,
      [org, trustId],
    );
    const liab = fromMinor(toMinor(liabilities.rows[0].total));
    const safeguarded = fromMinor(toMinor(trust.rows[0].balance));
    const variance = sub(safeguarded, liab);
    const status = compare(variance, '0.00') === 0 ? 'MATCHED' : 'BREAK';
    const id = randomUUID();
    await pool.query(
      `INSERT INTO emoney_float_reconciliations
         (id, org_id, trust_account_id, status, liabilities_total, safeguarded_total,
          variance, currency_code)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        org,
        trustId,
        status,
        liab,
        safeguarded,
        variance,
        trust.rows[0].currency_code,
      ],
    );
    await pool.query(
      `INSERT INTO emoney_float_reconciliation_status_log
         (status_log_id, org_id, recon_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,$4,'float_check')`,
      [randomUUID(), org, id, status],
    );
    return {
      id,
      status,
      liabilities_total: liab,
      safeguarded_total: safeguarded,
      variance,
      note: status === 'BREAK' ? 'Segregation break — ops ownership required' : 'Float matched',
    };
  }

  @Get('float-reconciliations/:id')
  async getFloatRecon(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const { rows } = await getPool().query(
      `SELECT * FROM emoney_float_reconciliations
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgIdHdr || PLATFORM_OPERATOR_ORG_ID],
    );
    if (rows.length === 0) return { error: 'float_recon_not_found' };
    return rows[0];
  }

  @Post('cbdc/wallets')
  async createCbdcWallet(@Body() body: { walletRef?: string; holderTypeCode?: string; currencyCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.walletRef?.trim() || !body?.currencyCode?.trim()) return { error: 'wallet_ref_and_currency_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO cbdc_wallets (id, org_id, wallet_ref, holder_type_code, currency_code) VALUES ($1,$2,$3,$4,$5)`,
      [id, org, body.walletRef.trim(), (body.holderTypeCode || 'INDIVIDUAL').trim().toUpperCase(), body.currencyCode.trim().toUpperCase()],
    );
    return { id, status: 'ACTIVE' };
  }

  @Get('cbdc/wallets')
  async listCbdcWallets(@Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT id, wallet_ref, holder_type_code, balance, currency_code, status, created_at FROM cbdc_wallets WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [org]);
    return { wallets: rows };
  }

  @Post('cbdc/tokens')
  async recordCbdcTokenEvent(@Body() body: { tokenRef?: string; walletId?: string; eventTypeCode?: string; amount?: number; currencyCode?: string; settlementModeCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.tokenRef?.trim() || !body?.eventTypeCode?.trim() || !body?.currencyCode?.trim()) return { error: 'token_ref_event_type_and_currency_required' };
    const eventType = body.eventTypeCode.trim().toUpperCase();
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount < 0) return { error: 'invalid_amount' };
    const currencyCode = body.currencyCode.trim().toUpperCase();
    const settlementModeCode = (body.settlementModeCode || 'ONLINE').trim().toUpperCase();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const id = randomUUID();
      await client.query(
        `INSERT INTO cbdc_token_lifecycle (id, org_id, token_ref, wallet_id, event_type_code, amount, currency_code, settlement_mode_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, org, body.tokenRef.trim(), body.walletId || null, eventType, amount, currencyCode, settlementModeCode],
      );
      if (body.walletId) {
        const delta = eventType === 'MINT' ? amount : eventType === 'REDEEM' ? -amount : 0;
        if (delta !== 0) {
          await client.query(`UPDATE cbdc_wallets SET balance = balance + $1, updated_at = now() WHERE id = $2 AND org_id = $3 AND deleted_at IS NULL`, [delta, body.walletId, org]);
        }
      }
      // Treasury position tracks minted supply minus redeemed supply.
      if (eventType === 'MINT' || eventType === 'REDEEM') {
        const treasuryDelta = eventType === 'MINT' ? amount : -amount;
        await client.query(
          `UPDATE cbdc_treasury_positions SET amount = amount + $1, updated_at = now() WHERE org_id = $2 AND currency_code = $3 AND status = 'OPEN' AND deleted_at IS NULL`,
          [treasuryDelta, org, currencyCode],
        );
      }
      await client.query('COMMIT');
      await recordAuditEvent({ orgId: org, eventType: 'CBDC_TOKEN_EVENT_RECORDED', resourceType: 'cbdc_token_lifecycle', resourceId: id, payload: { event_type: eventType, amount, currency_code: currencyCode, wallet_id: body.walletId || null } });
      return { id, status: 'RECORDED', event_type: eventType, settlement_mode: settlementModeCode };
    } catch (e: unknown) {
      await client.query('ROLLBACK');
      return { error: 'token_event_failed', detail: e instanceof Error ? e.message : String(e) };
    } finally {
      client.release();
    }
  }

  @Get('cbdc/tokens')
  async listCbdcTokenEvents(@Query('walletId') walletId?: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const params: unknown[] = [org];
    let sql = `SELECT id, token_ref, wallet_id, event_type_code, amount, currency_code, settlement_mode_code, status, created_at FROM cbdc_token_lifecycle WHERE org_id = $1 AND deleted_at IS NULL`;
    if (walletId) {
      params.push(walletId);
      sql += ` AND wallet_id = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { token_events: rows };
  }

  @Post('cbdc/treasury-positions')
  async createCbdcTreasuryPosition(@Body() body: { positionRef?: string; amount?: number; currencyCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.positionRef?.trim() || !body?.currencyCode?.trim()) return { error: 'position_ref_and_currency_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO cbdc_treasury_positions (id, org_id, position_ref, amount, currency_code) VALUES ($1,$2,$3,$4,$5)`,
      [id, org, body.positionRef.trim(), body.amount ?? 0, body.currencyCode.trim().toUpperCase()],
    );
    return { id, status: 'OPEN' };
  }


  @Post('cbdc/remittances')
  async recordCbdcRemittance(@Body() body: { fromWalletId?: string; toWalletId?: string; amount?: number; currencyCode?: string; corridorCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.fromWalletId?.trim() || !body?.toWalletId?.trim() || !body?.currencyCode?.trim()) return { error: 'from_wallet_to_wallet_and_currency_required' };
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) return { error: 'invalid_amount' };
    const currencyCode = body.currencyCode.trim().toUpperCase();
    const fromId = randomUUID();
    const toId = randomUUID();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await client.query(`INSERT INTO cbdc_token_lifecycle (id, org_id, token_ref, wallet_id, event_type_code, amount, currency_code, settlement_mode_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [fromId, org, `REMITTANCE-OUT-${fromId.slice(0,8)}`, body.fromWalletId.trim(), 'CROSS_BORDER_REMITTANCE_OUT', amount, currencyCode, 'ONLINE']);
      await client.query(`INSERT INTO cbdc_token_lifecycle (id, org_id, token_ref, wallet_id, event_type_code, amount, currency_code, settlement_mode_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [toId, org, `REMITTANCE-IN-${toId.slice(0,8)}`, body.toWalletId.trim(), 'CROSS_BORDER_REMITTANCE_IN', amount, currencyCode, 'ONLINE']);
      await client.query(`UPDATE cbdc_wallets SET balance = balance - $1, updated_at = now() WHERE id = $2 AND org_id = $3 AND deleted_at IS NULL`, [amount, body.fromWalletId.trim(), org]);
      await client.query(`UPDATE cbdc_wallets SET balance = balance + $1, updated_at = now() WHERE id = $2 AND org_id = $3 AND deleted_at IS NULL`, [amount, body.toWalletId.trim(), org]);
      await client.query('COMMIT');
      return { status: 'RECORDED', from_event: fromId, to_event: toId, corridor: body.corridorCode || 'UNSPECIFIED' };
    } catch (e: unknown) {
      await client.query('ROLLBACK');
      return { error: 'remittance_failed', detail: e instanceof Error ? e.message : String(e) };
    } finally {
      client.release();
    }
  }


  @Post('cbdc/offline-transactions')
  async recordOfflineTransaction(@Body() body: { tokenRef?: string; walletId?: string; eventTypeCode?: string; amount?: number; currencyCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.tokenRef?.trim() || !body?.eventTypeCode?.trim() || !body?.currencyCode?.trim()) return { error: 'token_ref_event_type_and_currency_required' };
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount < 0) return { error: 'invalid_amount' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO cbdc_token_lifecycle (id, org_id, token_ref, wallet_id, event_type_code, amount, currency_code, settlement_mode_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, org, body.tokenRef.trim(), body.walletId?.trim() || null, body.eventTypeCode.trim().toUpperCase(), amount, body.currencyCode.trim().toUpperCase(), 'OFFLINE'],
    );
    return { id, status: 'QUEUED_OFFLINE', settlement_mode_code: 'OFFLINE' };
  }

  @Post('cbdc/liquidity-simulation')
  liquiditySimulation(@Body() body: { positions?: { amount?: number }[] }) {
    const total = (body?.positions || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return { total_liquidity: total, gridlock_risk: total < 1000 ? 'HIGH' : 'LOW', scenarios: ['NORMAL', 'STRESS', 'GRIDLOCK'] };
  }

  @Post('cbdc/reserve-positions')
  async createReservePosition(@Body() body: { positionRef?: string; amount?: number; currencyCode?: string }, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    if (!body?.positionRef?.trim() || !body?.currencyCode?.trim()) return { error: 'position_ref_and_currency_required' };
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount < 0) return { error: 'invalid_amount' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO cbdc_treasury_positions (id, org_id, position_ref, amount, currency_code) VALUES ($1,$2,$3,$4,$5)`,
      [id, org, body.positionRef.trim(), amount, body.currencyCode.trim().toUpperCase()],
    );
    return { id, status: 'RECORDED' };
  }

  @Get('cbdc/innovation-kit')
  innovationKit() {
    return {
      title: 'CBDC Innovation Kit',
      steps: [
        'Create retail and wholesale wallets.',
        'Mint tokens into a treasury position.',
        'Transfer tokens between wallets.',
        'Run a cross-border remittance.',
        'Review settlement mode and reconciliation.',
      ],
    };
  }

  @Get('cbdc/treasury-positions')
  async listCbdcTreasuryPositions(@Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(`SELECT id, position_ref, amount, currency_code, status, created_at FROM cbdc_treasury_positions WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [org]);
    return { treasury_positions: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('emoney-service');

async function bootstrap() {
  enforceBootGuard('emoney-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'emoney-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
