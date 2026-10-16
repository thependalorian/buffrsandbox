import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { hasScope, introspectToken, SCOPE_COP } from '@buffrsandbox/open-banking-core';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * CoP (Confirmation of Payee) — name-match against synthetic account holder.
 * Distinct from CoF (Confirmation of Funds). Owns: cop_audit_logs.
 * UK CoP/CRM draft = comparative only (docs/institutions/STANDARDS_CROSSWALK.md).
 */
const SERVICE_NAME = 'cop-service';
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

const introspect = (auth?: string, cert?: string) => introspectToken(UPSTREAM_OIDC, auth, cert);

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3025, role: 'CoP' };
  }

  @Post('verifications')
  async verifyPayee(
    @Body()
    body: {
      account_id: string;
      payee_name: string;
      account_number_masked?: string;
    },
    @Headers('authorization') auth?: string, @Headers('x-client-cert') cert?: string,
  ) {
    const token = await introspect(auth, cert);
    if (!token.active) return { error: token.error || 'unauthorized' };
    if (!hasScope(token.scope, SCOPE_COP)) {
      return { error: 'insufficient_scope', required_scope: SCOPE_COP };
    }
    const payeeName = (body.payee_name || '').trim();
    if (!body.account_id || !payeeName) {
      return { error: 'invalid_request' };
    }

    let result: string;
    let suggestedName: string | null = null;
    let matchedAccountMasked: string | null = body.account_number_masked || null;

    try {
      const r = await serviceFetch(
        `${UPSTREAM_BANK}/${token.institution_code}/payee-check`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-org-id': token.org_id || PLATFORM_OPERATOR_ORG_ID,
          },
          body: JSON.stringify({
            account_id: body.account_id,
            payee_name: payeeName,
            account_number_masked: body.account_number_masked,
          }),
        },
      );
      if (r.status === 404) {
        result = 'ACCOUNT_UNAVAILABLE';
      } else if (r.status !== 200) {
        const errBody = (await r.json().catch(() => ({}))) as {
          error?: string;
        };
        result =
          errBody.error === 'account_not_found'
            ? 'ACCOUNT_UNAVAILABLE'
            : 'ACCOUNT_UNAVAILABLE';
      } else {
        const data = (await r.json()) as {
          result: string;
          suggested_name?: string | null;
          account_number_masked?: string | null;
        };
        result = data.result;
        suggestedName = data.suggested_name || null;
        matchedAccountMasked =
          data.account_number_masked || matchedAccountMasked;
      }
    } catch {
      result = 'UPSTREAM_UNAVAILABLE';
    }

    const logId = randomUUID();
    await getPool().query(
      `INSERT INTO cop_audit_logs
         (id, org_id, consent_id, account_id, payee_name, account_number_masked, result, suggested_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        logId,
        token.org_id || PLATFORM_OPERATOR_ORG_ID,
        token.consent_id,
        body.account_id,
        payeeName,
        matchedAccountMasked,
        result,
        suggestedName,
      ],
    );
    return {
      id: logId,
      account_id: body.account_id,
      payee_name: payeeName,
      account_number_masked: matchedAccountMasked,
      result,
      suggested_name: suggestedName,
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('cop-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'cop-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3025, '0.0.0.0');
  console.log('cop-service listening on 3025');
}
bootstrap();
