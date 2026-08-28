import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Query, Headers, Module } from '@nestjs/common';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { seedIfEmpty } from './seed.js';

const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

async function fetchBankJson(path: string, orgId?: string): Promise<Record<string, unknown>> {
  try {
    const r = await fetch(`${UPSTREAM_BANK}${path}`, {
      headers: { 'x-org-id': orgId || PLATFORM_OPERATOR_ORG_ID },
    });
    if (!r.ok) return { error: 'bank_upstream_error', status: r.status };
    return (await r.json()) as Record<string, unknown>;
  } catch (e: unknown) {
    return {
      error: 'bank_upstream_unavailable',
      detail: e instanceof Error ? e.message : String(e),
    };
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'synthetic-data-service', port: 3008 };
  }

  /**
   * Catalog: own-table counts for synthetic_customers/merchants;
   * bank_accounts/transactions counts via HTTP to bank-simulator (sole owner).
   */
  @Get('catalog')
  async catalog(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const [customers, merchants] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS n FROM synthetic_customers WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
      pool.query(
        `SELECT count(*)::int AS n FROM merchants WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
    ]);
    const bankStats = await fetchBankJson('/stats', org);
    const bankAccounts =
      typeof bankStats.bank_accounts === 'number' ? bankStats.bank_accounts : 0;
    const transactions =
      typeof bankStats.transactions === 'number' ? bankStats.transactions : 0;
    return {
      datasets: [
        { slug: 'synthetic_customers', rows: customers.rows[0].n },
        { slug: 'bank_accounts', rows: bankAccounts },
        { slug: 'merchants', rows: merchants.rows[0].n },
        { slug: 'transactions', rows: transactions },
      ],
      bank_stats_error: bankStats.error || null,
    };
  }

  /** Owned merchants list — used by pis-service as PIS beneficiaries (HTTP, not shared SQL). */
  @Get('merchants')
  async merchants(
    @Headers('x-org-id') orgId?: string,
    @Query('limit') limitParam?: string,
  ) {
    const pool = getPool();
    const limit = Math.min(Number(limitParam) || 25, 100);
    const { rows } = await pool.query(
      `SELECT id, name, mcc, metadata
       FROM merchants
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY name
       LIMIT $2`,
      [orgId || PLATFORM_OPERATOR_ORG_ID, limit],
    );
    return { merchants: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  await seedIfEmpty();
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  await app.listen(3008, '0.0.0.0');
  console.log('synthetic-data-service listening on 3008');
}
bootstrap();
