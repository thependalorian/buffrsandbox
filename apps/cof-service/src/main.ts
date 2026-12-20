import { startService } from '@buffrsandbox/service-kit';
import { serviceFetch } from '@buffrsandbox/auth';

import { Controller, Get, Post, Body, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

import { hasScope, introspectToken, SCOPE_COF } from '@buffrsandbox/open-banking-core';

/**
 * CoF (Confirmation of Funds) — Namibia OB §9.2.5 market use case on AIS balances.
 * Owns: cof_audit_logs. Split from oidc-service 2026-08-28.
 */
const SERVICE_NAME = 'cof-service';
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

const introspect = (auth?: string, cert?: string) => introspectToken(UPSTREAM_OIDC, auth, cert);

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3024, role: 'CoF' };
  }

  @Post('confirmations')
  async confirmFunds(
    @Body() body: { account_id: string; amount: number; currency_code?: string },
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
  ) {
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_COF)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_COF };
    }
    const amount = Number(body.amount);
    if (!body.account_id || !Number.isFinite(amount) || amount <= 0) {
      return { error: 'invalid_request' };
    }

    let result: string;
    try {
      const r = await serviceFetch(
        `${UPSTREAM_BANK}/${token.institution_code}/accounts/${body.account_id}`,
        { headers: { 'x-org-id': token.org_id || PLATFORM_OPERATOR_ORG_ID } },
      );
      if (r.status !== 200) {
        result = 'ACCOUNT_UNAVAILABLE';
      } else {
        const account = (await r.json()) as { balance?: number };
        result =
          Number(account.balance) >= amount ? 'FUNDS_AVAILABLE' : 'FUNDS_NOT_AVAILABLE';
      }
    } catch {
      result = 'UPSTREAM_UNAVAILABLE';
    }

    const logId = randomUUID();
    await getPool().query(
      `INSERT INTO cof_audit_logs (id, org_id, consent_id, account_id, amount, currency_code, result)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        logId,
        token.org_id || PLATFORM_OPERATOR_ORG_ID,
        token.consent_id,
        body.account_id,
        amount,
        body.currency_code || 'NAD',
        result,
      ],
    );
    return {
      id: logId,
      account_id: body.account_id,
      amount,
      currency_code: body.currency_code || 'NAD',
      result,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, {
  name: 'cof-service',
  port: 3024,
  // OAuth resource server: third parties call with an access token, not a platform session (API.md section 8).
  openRoutes: ['POST /confirmations'],
}).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
