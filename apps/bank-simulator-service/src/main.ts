import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Query, Headers, Module, Res } from '@nestjs/common';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';
import { publishEvent } from '@buffrsandbox/events';

const SERVICE_NAME = 'bank-simulator-service';

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type FaultScenario = { code: string; http_status: number; message: string };

const UPSTREAM_NOTIFICATIONS = process.env.UPSTREAM_NOTIFICATIONS || 'http://127.0.0.1:3013';

/**
 * Publishes to Redis instead of writing gamification tables directly — this
 * service does not own `gamification.hackathon_team_fault_coverage` or
 * `gamification.hackathon_badges` (hackathon-team-service does, since it
 * already owns `hackathon_teams`). An earlier version of this function wrote
 * those tables inline, a table-ownership violation of the standing
 * unbundle/decouple rule (docs/service-boundaries.md). Recorded only when the
 * caller identifies itself as a hackathon team via `x-hackathon-team-id`
 * (documented for hackathon participants integrating against the reference
 * bank) — this service has no other way to know a call belongs to a
 * hackathon team's integration test.
 *
 * "passed" here means the fault scenario was successfully triggered and its
 * response observed by the caller — the only signal bank-simulator-service can
 * actually attest to. It is NOT a claim that the caller's own error-handling code
 * is correct (this service cannot see the caller's code); that stronger claim
 * would need the caller to separately report a result, which doesn't exist yet.
 */
async function recordHackathonFaultCoverage(teamId: string | undefined, institution: string, errorBehavior: string) {
  if (!teamId) return;
  await publishEvent('hackathon.fault_scenario.fired', {
    team_id: teamId,
    institution,
    error_behavior: errorBehavior,
  });
}

/** V146/docs/prd.md gap #2 — push the assigned case officer the moment a
 *  fault-injection scenario actually fires, instead of leaving it for a later Deck
 *  review. Best-effort: a notification failure must never block the bank response. */
async function notifyFaultFired(orgId: string, institution: string, accountId: string, scenarioCode: string) {
  try {
    await fetch(`${UPSTREAM_NOTIFICATIONS}/send`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId },
      body: JSON.stringify({
        channel: 'EMAIL',
        template: 'fault_injection_fired',
        to: accountId,
        payload: { institution, account_id: accountId, scenario: scenarioCode },
      }),
    });
  } catch {
    // best-effort
  }
}

/**
 * Per-request fault-injection trigger (docs/open-questions.md Q23): the
 * `x-fault-scenario` header, validated against `type_definition` domain
 * `fault_scenario_code` — config-driven per the Wiebe rule, not a hardcoded list.
 * Applies for this one request only; never touches the account's persisted
 * metadata.error_behavior (that stays the per-account trigger).
 */
async function resolveRequestFaultScenario(headerValue?: string): Promise<FaultScenario | null> {
  if (!headerValue) return null;
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT code, metadata FROM type_definition
     WHERE domain = 'fault_scenario_code' AND code = $1 AND active = true`,
    [headerValue.toUpperCase()],
  );
  if (rows.length === 0) return null;
  const meta = rows[0].metadata || {};
  return { code: rows[0].code, http_status: meta.http_status || 500, message: meta.message || rows[0].code };
}

function matchPayeeName(
  submitted: string,
  holder: string,
): { code: 'MATCH' | 'CLOSE_MATCH' | 'NO_MATCH' } {
  const a = normalizeName(submitted);
  const b = normalizeName(holder);
  if (!a || !b) return { code: 'NO_MATCH' };
  if (a === b) return { code: 'MATCH' };
  const aTokens = new Set(a.split(' ').filter(Boolean));
  const bTokens = new Set(b.split(' ').filter(Boolean));
  if (aTokens.size === 0 || bTokens.size === 0) return { code: 'NO_MATCH' };
  let overlap = 0;
  for (const t of aTokens) {
    if (bTokens.has(t)) overlap += 1;
  }
  const ratio = overlap / Math.max(aTokens.size, bTokens.size);
  if (ratio >= 0.5 || a.includes(b) || b.includes(a)) {
    return { code: 'CLOSE_MATCH' };
  }
  return { code: 'NO_MATCH' };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'bank-simulator-service', port: 3005 };
  }

  /** Org-scoped row counts — used by synthetic-data-service /catalog over HTTP. */
  @Get('stats')
  async stats(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const [accounts, transactions] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS n FROM bank_accounts WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
      pool.query(`SELECT count(*)::int AS n FROM transactions WHERE org_id = $1`, [org]),
    ]);
    return {
      org_id: org,
      bank_accounts: accounts.rows[0].n,
      transactions: transactions.rows[0].n,
    };
  }

  /** Org-scoped transaction sample — replaces synthetic-data-service shared-DB reads. */
  @Get('transactions')
  async listTransactions(
    @Headers('x-org-id') orgId?: string,
    @Query('account_id') accountId?: string,
    @Query('limit') limitParam?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const n = Math.min(Number(limitParam || 10) || 10, 100);
    const pool = getPool();
    const { rows } = accountId
      ? await pool.query(
          `SELECT id, account_id, merchant_id, amount, currency_code, direction, status,
                  description, booked_at, metadata
           FROM transactions WHERE org_id = $1 AND account_id = $2
           ORDER BY booked_at DESC LIMIT $3`,
          [org, accountId, n],
        )
      : await pool.query(
          `SELECT id, account_id, merchant_id, amount, currency_code, direction, status,
                  description, booked_at, metadata
           FROM transactions WHERE org_id = $1
           ORDER BY booked_at DESC LIMIT $2`,
          [org, n],
        );
    return { account_id: accountId || null, data: rows };
  }

  @Get('telemetry')
  async telemetry(@Headers('x-org-id') orgId?: string, @Query('limit') limitParam?: string) {
    const pool = getPool();
    const limit = Math.min(Number(limitParam) || 50, 200);
    const { rows } = await pool.query(
      `SELECT method, path, status_code, duration_ms, institution_code, created_at
       FROM api_request_traces WHERE org_id = $1 AND service = $2
       ORDER BY created_at DESC LIMIT $3`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, SERVICE_NAME, limit],
    );
    return { service: SERVICE_NAME, traces: rows };
  }

  // Sole writer of bank_accounts/transactions — synthetic-data-service seeds through
  // this endpoint over HTTP rather than writing the tables directly.
  @Post(':institution/accounts')
  async createAccount(
    @Param('institution') institution: string,
    @Body()
    body: {
      customer_id: string;
      account_number_masked: string;
      account_type: string;
      product_category?: string;
      currency_code?: string;
      balance: number;
      status?: string;
      metadata?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const status = body.status || 'ACTIVE';
    await pool.query(
      `INSERT INTO bank_accounts
         (id, org_id, institution_code, customer_id, account_number_masked, account_type, product_category, currency_code, balance, status, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        org,
        institution,
        body.customer_id,
        body.account_number_masked,
        body.account_type,
        body.product_category || 'TRANSACTIONAL',
        body.currency_code || 'NAD',
        body.balance,
        status,
        JSON.stringify(body.metadata || {}),
      ],
    );
    await pool.query(
      `INSERT INTO bank_account_status_log
         (status_log_id, org_id, account_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, $4, 'create')`,
      [randomUUID(), org, id, status],
    );
    return { id, institution, customer_id: body.customer_id };
  }

  @Get(':institution/products')
  async products(@Param('institution') institution: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT product_category, account_type, count(*)::int AS accounts
       FROM bank_accounts
       WHERE org_id = $1 AND institution_code = $2 AND deleted_at IS NULL
       GROUP BY product_category, account_type
       ORDER BY product_category, account_type`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, institution],
    );
    return { institution, products: rows };
  }

  @Post(':institution/accounts/:accountId/transactions')
  async createTransaction(
    @Param('institution') institution: string,
    @Param('accountId') accountId: string,
    @Body()
    body: {
      merchant_id?: string;
      merchant_name?: string;
      amount: number;
      currency_code?: string;
      direction: string;
      status?: string;
      description?: string;
      booked_at?: string;
      metadata?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const status = body.status || 'POSTED';
    const metadata = {
      ...(body.metadata || {}),
      ...(body.merchant_name ? { merchant_name: body.merchant_name } : {}),
    };
    await pool.query(
      `INSERT INTO transactions
         (id, org_id, account_id, merchant_id, amount, currency_code, direction, status, description, booked_at, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::timestamptz, now()), $11)`,
      [
        id,
        org,
        accountId,
        body.merchant_id || null,
        body.amount,
        body.currency_code || 'NAD',
        body.direction,
        status,
        body.description || null,
        body.booked_at || null,
        JSON.stringify(metadata),
      ],
    );
    await pool.query(
      `INSERT INTO transaction_status_log
         (status_log_id, org_id, transaction_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, $4, 'create')`,
      [randomUUID(), org, id, status],
    );
    return { id, institution, account_id: accountId };
  }

  @Get(':institution/accounts')
  async accounts(
    @Param('institution') institution: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    // customer_name comes from metadata (set at seed) — no JOIN to synthetic_customers
    const { rows } = await pool.query(
      `SELECT ba.id, ba.account_number_masked, ba.account_type, ba.product_category, ba.currency_code,
              ba.balance, ba.status, ba.customer_id,
              COALESCE(ba.metadata->>'customer_name', ba.metadata->>'holder_name') AS customer_name,
              ba.metadata->>'error_behavior' AS error_behavior
       FROM bank_accounts ba
       WHERE ba.org_id = $1 AND ba.institution_code = $2 AND ba.deleted_at IS NULL
       ORDER BY ba.created_at`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, institution],
    );
    return { org_id: orgId || PLATFORM_OPERATOR_ORG_ID, institution, accounts: rows };
  }

  @Get(':institution/accounts/:accountId')
  async accountDetail(
    @Param('institution') institution: string,
    @Param('accountId') accountId: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-fault-scenario') faultScenarioHeader?: string,
    @Res() res?: Response,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const requestFault = await resolveRequestFaultScenario(faultScenarioHeader);
    if (requestFault) {
      res!.status(requestFault.http_status).json({ error: requestFault.code, message: requestFault.message, scope: 'per_request' });
      return;
    }
    const { rows } = await pool.query(
      `SELECT id, account_number_masked, account_type, product_category, currency_code, balance, status,
              metadata->>'error_behavior' AS error_behavior,
              (metadata->>'error_http_status')::int AS error_http_status,
              metadata->>'error_message' AS error_message
       FROM bank_accounts
       WHERE id = $1 AND org_id = $2 AND institution_code = $3 AND deleted_at IS NULL`,
      [accountId, org, institution],
    );
    if (rows.length === 0) {
      res!.status(404).json({ error: 'account_not_found' });
      return;
    }
    const account = rows[0];
    if (account.error_behavior) {
      res!.status(account.error_http_status || 500).json({ error: account.error_behavior, message: account.error_message });
      return;
    }
    res!.status(200).json({
      id: account.id,
      account_number_masked: account.account_number_masked,
      account_type: account.account_type,
      product_category: account.product_category,
      currency_code: account.currency_code,
      balance: account.balance,
      status: account.status,
    });
  }

  @Get(':institution/accounts/:accountId/transactions')
  async transactions(
    @Param('institution') institution: string,
    @Param('accountId') accountId: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-fault-scenario') faultScenarioHeader?: string,
    @Headers('x-hackathon-team-id') hackathonTeamId?: string,
    @Res() res?: Response,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const requestFault = await resolveRequestFaultScenario(faultScenarioHeader);
    if (requestFault) {
      await notifyFaultFired(org, institution, accountId, requestFault.code);
      await recordHackathonFaultCoverage(hackathonTeamId, institution, requestFault.code);
      res!.status(requestFault.http_status).json({ error: requestFault.code, message: requestFault.message, scope: 'per_request' });
      return;
    }

    const account = await pool.query(
      `SELECT metadata->>'error_behavior' AS error_behavior,
              (metadata->>'error_http_status')::int AS error_http_status,
              metadata->>'error_message' AS error_message
       FROM bank_accounts
       WHERE id = $1 AND org_id = $2 AND institution_code = $3 AND deleted_at IS NULL`,
      [accountId, org, institution],
    );
    if (account.rowCount === 0) {
      res!.status(404).json({ error: 'account_not_found' });
      return;
    }
    const fault = account.rows[0];
    if (fault.error_behavior) {
      await notifyFaultFired(org, institution, accountId, fault.error_behavior);
      await recordHackathonFaultCoverage(hackathonTeamId, institution, fault.error_behavior);
      res!.status(fault.error_http_status || 500).json({
        error: fault.error_behavior,
        message: fault.error_message,
      });
      return;
    }

    // No JOIN merchants — merchant_name lives in transactions.metadata (set at POST)
    const { rows } = await pool.query(
      `SELECT t.id, t.amount, t.currency_code, t.direction, t.status, t.description,
              t.booked_at, t.merchant_id,
              t.metadata->>'merchant_name' AS merchant_name
       FROM transactions t
       JOIN bank_accounts ba ON ba.id = t.account_id
       WHERE t.org_id = $1 AND t.account_id = $2 AND ba.institution_code = $3
       ORDER BY t.booked_at DESC
       LIMIT 50`,
      [org, accountId, institution],
    );
    res!.status(200).json({ institution, account_id: accountId, transactions: rows });
  }

  @Get(':institution/accounts/:accountId/balances')
  async balances(
    @Param('institution') institution: string,
    @Param('accountId') accountId: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-fault-scenario') faultScenarioHeader?: string,
    @Res() res?: Response,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const requestFault = await resolveRequestFaultScenario(faultScenarioHeader);
    if (requestFault) {
      res!.status(requestFault.http_status).json({ error: requestFault.code, message: requestFault.message, scope: 'per_request' });
      return;
    }
    const { rows } = await pool.query(
      `SELECT id, currency_code, balance, status,
              metadata->>'error_behavior' AS error_behavior,
              (metadata->>'error_http_status')::int AS error_http_status,
              metadata->>'error_message' AS error_message
       FROM bank_accounts
       WHERE id = $1 AND org_id = $2 AND institution_code = $3 AND deleted_at IS NULL`,
      [accountId, org, institution],
    );
    if (rows.length === 0) {
      res!.status(404).json({ error: 'account_not_found' });
      return;
    }
    const account = rows[0];
    if (account.error_behavior) {
      res!.status(account.error_http_status || 500).json({
        error: account.error_behavior,
        message: account.error_message,
      });
      return;
    }
    const amount = Number(account.balance);
    res!.status(200).json({
      institution,
      account_id: accountId,
      balances: [
        { type: 'CURRENT', amount, currency_code: account.currency_code || 'NAD' },
        { type: 'AVAILABLE', amount, currency_code: account.currency_code || 'NAD' },
      ],
    });
  }

  /**
   * CoP payee-check — compare submitted payee_name to holder name stored on
   * bank_accounts.metadata at seed (no JOIN to synthetic_customers).
   */
  @Post(':institution/payee-check')
  async payeeCheck(
    @Param('institution') institution: string,
    @Body()
    body: {
      account_id: string;
      payee_name: string;
      account_number_masked?: string;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-fault-scenario') faultScenarioHeader?: string,
    @Res() res?: Response,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const payeeName = (body.payee_name || '').trim();
    if (!body.account_id || !payeeName) {
      res!.status(400).json({ error: 'invalid_payee_check' });
      return;
    }
    const requestFault = await resolveRequestFaultScenario(faultScenarioHeader);
    if (requestFault) {
      res!.status(requestFault.http_status).json({ error: requestFault.code, message: requestFault.message, scope: 'per_request' });
      return;
    }

    const { rows } = await pool.query(
      `SELECT ba.id, ba.account_number_masked, ba.status,
              ba.metadata->>'error_behavior' AS error_behavior,
              (ba.metadata->>'error_http_status')::int AS error_http_status,
              ba.metadata->>'error_message' AS error_message,
              COALESCE(ba.metadata->>'customer_name', ba.metadata->>'holder_name', '') AS customer_name
       FROM bank_accounts ba
       WHERE ba.id = $1 AND ba.org_id = $2 AND ba.institution_code = $3 AND ba.deleted_at IS NULL`,
      [body.account_id, org, institution],
    );
    if (rows.length === 0) {
      res!.status(404).json({ error: 'account_not_found' });
      return;
    }
    const account = rows[0];
    if (account.error_behavior) {
      res!.status(account.error_http_status || 500).json({
        error: account.error_behavior,
        message: account.error_message,
      });
      return;
    }

    const holder = String(account.customer_name || '');
    const result = matchPayeeName(payeeName, holder);
    res!.status(200).json({
      account_id: account.id,
      account_number_masked: account.account_number_masked,
      result: result.code,
      suggested_name: result.code === 'CLOSE_MATCH' ? holder : null,
      institution,
    });
  }

  @Post(':institution/payments')
  async initiatePayment(
    @Param('institution') institution: string,
    @Body()
    body: {
      account_id: string;
      amount: number;
      currency_code?: string;
      creditor_name: string;
      creditor_account?: string;
      payment_type?: string;
      description?: string;
      idempotency_key?: string;
    },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-fault-scenario') faultScenarioHeader?: string,
    @Headers('x-hackathon-team-id') hackathonTeamId?: string,
    @Res() res?: Response,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const amount = Number(body.amount);
    if (!body.account_id || !Number.isFinite(amount) || amount <= 0 || !body.creditor_name) {
      res!.status(400).json({ error: 'invalid_payment_request' });
      return;
    }
    const paymentType = body.payment_type || 'EnCR';
    if (!['ON_US', 'EnCR', 'NRTC', 'EnDo', 'INSTANT'].includes(paymentType)) {
      res!.status(400).json({
        error: 'unsupported_payment_type',
        supported: ['ON_US', 'EnCR', 'NRTC', 'EnDo', 'INSTANT'],
      });
      return;
    }
    const requestFault = await resolveRequestFaultScenario(faultScenarioHeader);
    if (requestFault) {
      await notifyFaultFired(org, institution, body.account_id, requestFault.code);
      await recordHackathonFaultCoverage(hackathonTeamId, institution, requestFault.code);
      res!.status(requestFault.http_status).json({ error: requestFault.code, message: requestFault.message, scope: 'per_request' });
      return;
    }

    // Duplicate idempotency-key replay (docs/open-questions.md Q24): a retry with the
    // same key returns the original cached response instead of re-debiting the account.
    if (body.idempotency_key) {
      const cached = await pool.query(
        `SELECT response_status, response_body FROM bank_payment_idempotency
         WHERE org_id = $1 AND institution_code = $2 AND idempotency_key = $3 AND deleted_at IS NULL`,
        [org, institution, body.idempotency_key],
      );
      if (cached.rowCount && cached.rowCount > 0) {
        res!
          .status(cached.rows[0].response_status)
          .json({ ...cached.rows[0].response_body, replayed: true });
        return;
      }
    }

    const paymentRef = randomUUID();
    const txnId = randomUUID();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const account = await client.query(
        `SELECT id, balance, currency_code, status,
                metadata->>'error_behavior' AS error_behavior,
                (metadata->>'error_http_status')::int AS error_http_status,
                metadata->>'error_message' AS error_message
         FROM bank_accounts
         WHERE id = $1 AND org_id = $2 AND institution_code = $3 AND deleted_at IS NULL
         FOR UPDATE`,
        [body.account_id, org, institution],
      );
      if (account.rowCount === 0) {
        await client.query('ROLLBACK');
        res!.status(404).json({ error: 'account_not_found' });
        return;
      }
      const row = account.rows[0];
      if (row.error_behavior) {
        await client.query('ROLLBACK');
        await notifyFaultFired(org, institution, body.account_id, row.error_behavior);
        await recordHackathonFaultCoverage(hackathonTeamId, institution, row.error_behavior);
        res!.status(row.error_http_status || 500).json({
          error: row.error_behavior,
          message: row.error_message,
        });
        return;
      }
      if (row.status !== 'ACTIVE') {
        await client.query('ROLLBACK');
        res!.status(409).json({ error: 'account_not_active', status: row.status });
        return;
      }
      if (Number(row.balance) < amount) {
        await client.query('ROLLBACK');
        res!.status(422).json({
          error: 'insufficient_funds',
          balance: Number(row.balance),
          amount,
        });
        return;
      }

      const currency = body.currency_code || row.currency_code || 'NAD';
      await client.query(
        `UPDATE bank_accounts SET balance = balance - $1, updated_at = now()
         WHERE id = $2 AND org_id = $3`,
        [amount, body.account_id, org],
      );
      await client.query(
        `INSERT INTO transactions
           (id, org_id, account_id, amount, currency_code, direction, status, description, booked_at)
         VALUES ($1, $2, $3, $4, $5, 'OUT', 'POSTED', $6, now())`,
        [
          txnId,
          org,
          body.account_id,
          amount,
          currency,
          body.description ||
            `PIS ${paymentType} to ${body.creditor_name} (${paymentRef.slice(0, 8)})`,
        ],
      );
      await client.query(
        `INSERT INTO transaction_status_log
           (status_log_id, org_id, transaction_id, old_status, new_status, reason)
         VALUES ($1, $2, $3, NULL, 'POSTED', 'pis_payment')`,
        [randomUUID(), org, txnId],
      );
      const refreshed = await client.query(
        `SELECT balance FROM bank_accounts WHERE id = $1`,
        [body.account_id],
      );
      const responseBody = {
        payment_ref: paymentRef,
        transaction_id: txnId,
        institution,
        account_id: body.account_id,
        amount,
        currency_code: currency,
        payment_type: paymentType,
        creditor_name: body.creditor_name,
        creditor_account: body.creditor_account || null,
        status: 'ACCEPTED',
        balance_after: Number(refreshed.rows[0]?.balance),
      };
      if (body.idempotency_key) {
        await client.query(
          `INSERT INTO bank_payment_idempotency
             (id, org_id, institution_code, idempotency_key, response_status, response_body)
           VALUES ($1, $2, $3, $4, 201, $5)`,
          [randomUUID(), org, institution, body.idempotency_key, JSON.stringify(responseBody)],
        );
      }
      await client.query('COMMIT');
      res!.status(201).json(responseBody);
    } catch (e: unknown) {
      await client.query('ROLLBACK').catch(() => {});
      // Concurrent replay of the same key raced past the pre-check above — the other
      // request's cached response is now the source of truth; return it rather than error.
      if (body.idempotency_key && (e as { code?: string })?.code === '23505') {
        const cached = await pool.query(
          `SELECT response_status, response_body FROM bank_payment_idempotency
           WHERE org_id = $1 AND institution_code = $2 AND idempotency_key = $3 AND deleted_at IS NULL`,
          [org, institution, body.idempotency_key],
        );
        if (cached.rowCount && cached.rowCount > 0) {
          res!.status(cached.rows[0].response_status).json({ ...cached.rows[0].response_body, replayed: true });
          return;
        }
      }
      const detail = e instanceof Error ? e.message : String(e);
      res!.status(500).json({ error: 'payment_failed', detail });
    } finally {
      client.release();
    }
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME, { institutionFromPath: true }));
  await app.listen(3005, '0.0.0.0');
  console.log('bank-simulator-service listening on 3005');
}
bootstrap();
