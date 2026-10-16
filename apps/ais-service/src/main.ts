import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Param, Headers, Query, Module } from '@nestjs/common';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { hasScope, introspectToken, SCOPE_AIS } from '@buffrsandbox/open-banking-core';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * AIS (Account Information Services) — Namibia OB §9.2.5 List Accounts /
 * Get Account Balance / List Transactions.
 * No owned tables: introspects tokens via oidc-service, reads accounts
 * via bank-simulator-service. Split from oidc-service 2026-08-28.
 */
const SERVICE_NAME = 'ais-service';
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

const introspect = (auth?: string, cert?: string) => introspectToken(UPSTREAM_OIDC, auth, cert);

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3022, role: 'AIS' };
  }

  @Get('accounts')
  async accounts(
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
    @Query('status') statusFilter?: string,
  ) {
    const token = await introspect(auth, cert);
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
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
  ) {
    const token = await introspect(auth, cert);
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
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
  ) {
    const token = await introspect(auth, cert);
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
  hardenService(app, 'ais-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3022, '0.0.0.0');
  console.log('ais-service listening on 3022');
}
bootstrap();
