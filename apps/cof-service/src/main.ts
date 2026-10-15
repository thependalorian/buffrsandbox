import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * CoF (Confirmation of Funds) — Namibia OB §9.2.5 market use case on AIS balances.
 * Owns: cof_audit_logs. Split from open-banking-service 2026-08-28.
 */
const SERVICE_NAME = 'cof-service';
const SCOPE_COF = 'banking:payments.read';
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
    return { status: 'ok', service: SERVICE_NAME, port: 3024, role: 'CoF' };
  }

  @Post('confirmations')
  async confirmFunds(
    @Body() body: { account_id: string; amount: number; currency_code?: string },
    @Headers('authorization') auth?: string,
  ) {
    const token = await introspect(auth);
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

async function bootstrap() {
  enforceBootGuard('cof-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(3024, '0.0.0.0');
  console.log('cof-service listening on 3024');
}
bootstrap();
