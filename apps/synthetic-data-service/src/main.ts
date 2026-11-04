import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Query, Headers, Module } from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { seedIfEmpty } from './seed.js';
import { seedCrowdfundingParties } from './crowdfunding-seed.js';

const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';

async function fetchBankJson(path: string, orgId?: string): Promise<Record<string, unknown>> {
  try {
    const r = await serviceFetch(`${UPSTREAM_BANK}${path}`, {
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

// D35/D36 — a real-PII-shaped check against the seed itself, not a business
// decision about what "PII" means at large: three narrow, defensible pattern
// classes that a synthetic generator should never produce. Namibian National
// ID (11 consecutive digits — the actual format), a real Namibian mobile
// number, or an email address (synthetic display names/descriptions should
// never contain one at all).
const NAM_ID_RE = /\b\d{11}\b/;
const NAM_MOBILE_RE = /(\+264|0)(60|81|82|85|86)\d{7}\b/;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

type PiiFinding = { source: string; field: string; record_id: string; pattern: string };

function scanText(text: string | null | undefined, source: string, field: string, recordId: string, out: PiiFinding[]) {
  if (!text) return;
  if (NAM_ID_RE.test(text)) out.push({ source, field, record_id: recordId, pattern: 'namibian_id_shaped' });
  if (NAM_MOBILE_RE.test(text)) out.push({ source, field, record_id: recordId, pattern: 'namibian_mobile_shaped' });
  if (EMAIL_RE.test(text)) out.push({ source, field, record_id: recordId, pattern: 'email_address' });
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'synthetic-data-service', port: 3008 };
  }

  /** D35/D36 — run the PII-attestation gate against the org's own seed and
   *  store a signed (hashed), regulator-presentable artifact. Scans the
   *  tables this service owns directly (synthetic_parties, merchants) and
   *  bank-simulator's transaction descriptions via its existing HTTP endpoint
   *  (never a direct cross-service table read — see docs/service-boundaries.md). */
  @Post('pii-attestation/run')
  async runPiiAttestation(
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') requestedByUserId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const findings: PiiFinding[] = [];
    let recordsScanned = 0;

    const customers = await pool.query(
      `SELECT id, display_name, external_ref FROM synthetic_parties WHERE org_id = $1 AND deleted_at IS NULL`,
      [org],
    );
    for (const c of customers.rows) {
      recordsScanned += 1;
      scanText(c.display_name, 'synthetic_parties', 'display_name', c.id, findings);
      scanText(c.external_ref, 'synthetic_parties', 'external_ref', c.id, findings);
    }

    const merchants = await pool.query(
      `SELECT id, name FROM merchants WHERE org_id = $1 AND deleted_at IS NULL`,
      [org],
    );
    for (const m of merchants.rows) {
      recordsScanned += 1;
      scanText(m.name, 'merchants', 'name', m.id, findings);
    }

    const txnData = await fetchBankJson(`/transactions?limit=100`, org);
    const txns = Array.isArray(txnData.data) ? (txnData.data as Array<{ id: string; description?: string }>) : [];
    for (const t of txns) {
      recordsScanned += 1;
      scanText(t.description, 'transactions', 'description', t.id, findings);
    }

    const passed = findings.length === 0;
    const bundle = {
      org_id: org,
      attested_at: new Date().toISOString(),
      records_scanned: recordsScanned,
      findings,
      passed,
      note: 'D35/D36 pattern classes checked: Namibian-ID-shaped 11-digit sequences, Namibian-mobile-shaped numbers, email addresses. A pass means none were found — it is not a formal PII-law compliance certification.',
    };
    const contentHash = createHash('sha256').update(JSON.stringify(bundle)).digest('hex');
    const id = randomUUID();
    await pool.query(
      `INSERT INTO pii_attestations (id, org_id, requested_by_user_id, records_scanned, findings_count, findings, passed, content_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, org, requestedByUserId || null, recordsScanned, findings.length, JSON.stringify(findings), passed, contentHash],
    );
    return { id, ...bundle, content_hash: `sha256:${contentHash}` };
  }

  @Get('pii-attestation/latest')
  async latestPiiAttestation(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, org_id, records_scanned, findings_count, findings, passed, content_hash, created_at
       FROM pii_attestations WHERE org_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [org],
    );
    if (rows.length === 0) {
      return { attestation: null };
    }
    return { attestation: { ...rows[0], content_hash: `sha256:${rows[0].content_hash}` } };
  }

  /**
   * Catalog: own-table counts for synthetic_parties (dataset slug kept as synthetic_customers for clients)/merchants;
   * bank_accounts/transactions counts via HTTP to bank-simulator (sole owner).
   */
  @Get('catalog')
  async catalog(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const [customers, merchants] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS n FROM synthetic_parties WHERE org_id = $1 AND party_type_code = 'PERSON' AND deleted_at IS NULL`,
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

const logger = createLogger('synthetic-data-service');

async function bootstrap() {
  await seedIfEmpty();
  await seedCrowdfundingParties();
  enforceBootGuard('synthetic-data-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'synthetic-data-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  await app.listen(Number(process.env.PORT) || 3008, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3008 });
}
bootstrap();
