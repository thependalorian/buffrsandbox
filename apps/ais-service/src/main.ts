import { startService } from '@buffrsandbox/service-kit';
import { connectionStamp, resolveConnectionMode, serviceFetch } from '@buffrsandbox/auth';

import { Controller, Get, Param, Headers, Query, Module } from '@nestjs/common';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

import { hasScope, introspectToken, SCOPE_AIS } from '@buffrsandbox/open-banking-core';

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
    @Headers('x-connection-mode') connectionMode?: string,
    @Query('status') statusFilter?: string,
  ) {
    const mode = resolveConnectionMode(connectionMode, 'bank-simulator');
    if (!mode.ok) return { error: mode.error, detail: mode.detail };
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
      return { institution: token.institution_code, accounts, ...mode.stamp };
    } catch (e: unknown) {
      return {
        error: 'upstream_unavailable',
        detail: e instanceof Error ? e.message : String(e),
        ...connectionStamp('bank-simulator'),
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

startService(AppModule, {
  name: 'ais-service',
  port: 3022,
  // OAuth resource server: third parties call with an access token, not a platform session (API.md §8).
  openRoutes: ['GET /accounts', 'GET /accounts/*'],
}).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
