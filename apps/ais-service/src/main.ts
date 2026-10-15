import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Param, Headers, Query, Module } from '@nestjs/common';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * AIS (Account Information Services) — Namibia OB §9.2.5 List Accounts /
 * Get Account Balance / List Transactions.
 * No owned tables: introspects tokens via open-banking-service, reads accounts
 * via bank-simulator-service. Split from open-banking-service 2026-08-28.
 */
const SERVICE_NAME = 'ais-service';
const SCOPE_AIS = 'banking:accounts.basic.read';
const UPSTREAM_OB = process.env.UPSTREAM_OB || 'http://127.0.0.1:3004';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

type TokenCtx = {
  active: boolean;
  consent_id?: string;
  scope?: string;
  institution_code?: string;
  org_id?: string;
  error?: string;
};


function hasScope(scope: string | undefined, required: string): boolean {
  return (scope || '').split(/\s+/).includes(required);
}

async function introspect(auth?: string): Promise<TokenCtx> {
  if (!auth) return { active: false, error: 'unauthorized' };
  try {
    const r = await serviceFetch(`${UPSTREAM_OB}/introspect`, {
      headers: { authorization: auth },
    });
    return (await r.json()) as TokenCtx;
  } catch {
    return { active: false, error: 'introspect_unavailable' };
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3022, role: 'AIS' };
  }

  @Get('accounts')
  async accounts(
    @Headers('authorization') auth?: string,
    @Query('status') statusFilter?: string,
  ) {
    const token = await introspect(auth);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_AIS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_AIS };
    }
    try {
      const r = await serviceFetch(`${UPSTREAM_BANK}/${token.institution_code}/accounts`, {
        headers: { 'x-org-id': token.org_id || PLATFORM_OPERATOR_ORG_ID },
      });
      const data = (await r.json()) as { accounts?: Array<Record<string, unknown>> };
      let accounts = Array.isArray(data.accounts) ? data.accounts : [];
      if (statusFilter === 'open') {
        accounts = accounts.filter((a) => String(a.status || '').toUpperCase() === 'ACTIVE');
      } else if (statusFilter === 'closed') {
        accounts = accounts.filter((a) => String(a.status || '').toUpperCase() !== 'ACTIVE');
      }
      return { institution: token.institution_code, accounts };
    } catch (e: unknown) {
      return {
        error: 'upstream_unavailable',
        detail: e instanceof Error ? e.message : String(e),
      };
    }
  }

  @Get('accounts/:accountId/balances')
  async balances(
    @Param('accountId') accountId: string,
    @Headers('authorization') auth?: string,
  ) {
    const token = await introspect(auth);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_AIS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_AIS };
    }
    try {
      const r = await serviceFetch(
        `${UPSTREAM_BANK}/${token.institution_code}/accounts/${accountId}/balances`,
        { headers: { 'x-org-id': token.org_id || PLATFORM_OPERATOR_ORG_ID } },
      );
      return await r.json();
    } catch (e: unknown) {
      return {
        error: 'upstream_unavailable',
        detail: e instanceof Error ? e.message : String(e),
      };
    }
  }

  @Get('accounts/:accountId/transactions')
  async transactions(
    @Param('accountId') accountId: string,
    @Headers('authorization') auth?: string,
  ) {
    const token = await introspect(auth);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_AIS)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_AIS };
    }
    try {
      const r = await serviceFetch(
        `${UPSTREAM_BANK}/${token.institution_code}/accounts/${accountId}/transactions`,
        { headers: { 'x-org-id': token.org_id || PLATFORM_OPERATOR_ORG_ID } },
      );
      return await r.json();
    } catch (e: unknown) {
      return {
        error: 'upstream_unavailable',
        detail: e instanceof Error ? e.message : String(e),
      };
    }
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('ais-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(3022, '0.0.0.0');
  console.log('ais-service listening on 3022');
}
bootstrap();
