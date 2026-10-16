import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Query, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Simulated Namibian ATM/VTM/blockchain-ATM network -- sandbox stand-in only,
 * no real cash movement, no third-party crypto rail. Owns: atm_terminals,
 * atm_terminal_status_log, atm_transactions, atm_transaction_status_log (0054).
 * Cash withdrawal/deposit optionally debits/credits a synthetic bank account
 * via UPSTREAM_BANK; crypto ops stay fully local/simulated.
 */
const SERVICE_NAME = 'atm-service';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';
const CASH_TYPES = ['CASH_WITHDRAWAL', 'CASH_DEPOSIT'];
const TRANSACTION_TYPES = ['CASH_WITHDRAWAL', 'CASH_DEPOSIT', 'CRYPTO_BUY', 'CRYPTO_SELL', 'BALANCE_INQUIRY'];

async function writeTerminalStatusLog(
  orgId: string,
  terminalId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO atm_terminal_status_log
       (status_log_id, org_id, terminal_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, terminalId, oldStatus, newStatus, reason],
  );
}

async function writeTransactionStatusLog(
  orgId: string,
  transactionId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO atm_transaction_status_log
       (status_log_id, org_id, transaction_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, transactionId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3044 };
  }

  @Get('terminals')
  async listTerminals(
    @Query('atm_type') atmType?: string,
    @Query('region') region?: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const conditions = ['org_id = $1', 'deleted_at IS NULL'];
    const params: string[] = [org];
    if (atmType) {
      params.push(atmType);
      conditions.push(`atm_type = $${params.length}`);
    }
    if (region) {
      params.push(region);
      conditions.push(`region = $${params.length}`);
    }
    const { rows } = await getPool().query(
      `SELECT id, terminal_code, atm_type, operator_name, region, supports_cash, supports_crypto, status
       FROM atm_terminals WHERE ${conditions.join(' AND ')} ORDER BY terminal_code`,
      params,
    );
    return { terminals: rows };
  }

  @Post('terminals')
  async createTerminal(
    @Body()
    body: {
      terminal_code: string;
      atm_type: string;
      operator_name: string;
      region?: string;
      supports_cash?: boolean;
      supports_crypto?: boolean;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.terminal_code || !body?.atm_type || !body?.operator_name) {
      return { error: 'terminal_code_atm_type_and_operator_name_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO atm_terminals
         (id, org_id, terminal_code, atm_type, operator_name, region, supports_cash, supports_crypto, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'OPERATIONAL')`,
      [
        id,
        org,
        body.terminal_code,
        body.atm_type,
        body.operator_name,
        body.region || null,
        body.supports_cash ?? true,
        body.supports_crypto ?? false,
      ],
    );
    await writeTerminalStatusLog(org, id, null, 'OPERATIONAL', 'terminal_created');
    return { id, status: 'OPERATIONAL' };
  }

  @Post('terminals/:id/status')
  async updateTerminalStatus(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM atm_terminals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'terminal_not_found' };
    await getPool().query(`UPDATE atm_terminals SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [
      body.status,
      id, org]);
    await writeTerminalStatusLog(org, id, current.rows[0].status, body.status, body.reason || 'status_update');
    return { id, status: body.status };
  }

  @Post('transactions')
  async createTransaction(
    @Body()
    body: {
      terminal_id: string;
      transaction_type: string;
      amount?: number;
      currency_code?: string;
      crypto_asset_code?: string;
      account_ref?: string;
      institution_code?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.terminal_id || !body?.transaction_type) {
      return { error: 'terminal_id_and_transaction_type_required' };
    }
    if (!TRANSACTION_TYPES.includes(body.transaction_type)) {
      return { error: 'invalid_transaction_type', valid: TRANSACTION_TYPES };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const terminal = await getPool().query(
      `SELECT id, status FROM atm_terminals WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [body.terminal_id, org],
    );
    if (terminal.rowCount === 0) return { error: 'terminal_not_found' };
    if (terminal.rows[0].status !== 'OPERATIONAL') {
      return { error: 'terminal_not_operational', status: terminal.rows[0].status };
    }

    const id = randomUUID();
    const currency = body.currency_code || 'NAD';
    let status = 'COMPLETED';
    let bankResult: Record<string, unknown> | null = null;

    if (CASH_TYPES.includes(body.transaction_type) && body.account_ref && body.institution_code) {
      try {
        const r = await serviceFetch(
          `${UPSTREAM_BANK}/${body.institution_code}/accounts/${body.account_ref}/transactions`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-org-id': org },
            body: JSON.stringify({
              amount: body.amount,
              currency_code: currency,
              direction: body.transaction_type === 'CASH_WITHDRAWAL' ? 'DEBIT' : 'CREDIT',
              status: 'POSTED',
              description: `ATM ${body.transaction_type}`,
              metadata: { atm_transaction_id: id, terminal_id: body.terminal_id },
            }),
          },
        );
        bankResult = (await r.json()) as Record<string, unknown>;
        if (!r.ok || bankResult.error) status = 'FAILED';
      } catch (e: unknown) {
        status = 'FAILED';
        bankResult = { error: 'bank_upstream_unavailable', detail: e instanceof Error ? e.message : String(e) };
      }
    }

    await getPool().query(
      `INSERT INTO atm_transactions
         (id, org_id, terminal_id, transaction_type, amount, currency_code, crypto_asset_code, account_ref, status, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        org,
        body.terminal_id,
        body.transaction_type,
        body.amount ?? null,
        currency,
        body.crypto_asset_code || null,
        body.account_ref || null,
        status,
        JSON.stringify({ bank_result: bankResult }),
      ],
    );
    await writeTransactionStatusLog(org, id, null, status, 'transaction_created');
    return { id, status, transaction_type: body.transaction_type, amount: body.amount, currency_code: currency };
  }

  @Get('transactions/:id')
  async getTransaction(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, terminal_id, transaction_type, amount, currency_code, crypto_asset_code, account_ref, status, created_at
       FROM atm_transactions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'transaction_not_found' };
    return rows[0];
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('atm-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'atm-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3044, '0.0.0.0');
  console.log('atm-service listening on 3044');
}
bootstrap();
