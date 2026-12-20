import { corsOptions, enforceBootGuard, isServiceCall, serviceFetch, DatabaseErrorFilter, resolveConnectionMode } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, ForbiddenException, Get, Post, Delete, Query, Headers, Param, Module, BadRequestException } from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { disposeWorkspaceDatasets, resetWorkspaceDatasets } from './workspace-datasets';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { seedIfEmpty } from './seed.js';
import { privacyBudget } from './calibration.js';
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'synthetic-data-service', port: 3008 };
  }

  /** Calibration manifest + privacy budget for the synthetic data engine (G-085). */
  @Get('calibration')
  async calibration(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT code, label, metadata FROM type_definition WHERE domain = 'synthetic_calibration' AND active = true ORDER BY sort_order`,
    );
    return {
      privacy_budget: privacyBudget(),
      manifest: rows,
      census_vintage: '2023-phc',
      national_population: 3022401,
    };
  }

  /** D35/D36 — run the PII-attestation gate against the org's own seed and
   *  store a signed (hashed), regulator-presentable artifact. Scans the
   *  tables this service owns directly (synthetic_parties, merchants) and
   *  bank-simulator's transaction descriptions via its existing HTTP endpoint
   *  (never a direct cross-service table read — see docs/ARCHITECTURE.md). */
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
   * Catalog: counts plus dataset_catalogue metadata (G-064). Org-scoped;
   * optional workspace_id attaches that workspace's seed fingerprint (G-060).
   */
  /** Internal: called by workspace-service with the service token after it checked the workspace belongs to the organisation. */
  @Post('workspace-datasets/:workspaceId/reset')
  async resetWorkspace(@Param('workspaceId') workspaceId: string, @Headers() headers: Record<string, string | undefined>, @Headers('x-org-id') orgId?: string) {
    if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
    if (!UUID.test(workspaceId) || !UUID.test(String(orgId ?? ''))) throw new BadRequestException({ error: 'workspace_and_org_required' });
    return { workspace_id: workspaceId, datasets_reset: await resetWorkspaceDatasets(getPool(), String(orgId), workspaceId) };
  }

  /** Internal: soft-deletes the dataset state of a destroyed workspace. */
  @Post('workspace-datasets/:workspaceId/dispose')
  async disposeWorkspace(@Param('workspaceId') workspaceId: string, @Headers() headers: Record<string, string | undefined>, @Headers('x-org-id') orgId?: string) {
    if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
    if (!UUID.test(workspaceId) || !UUID.test(String(orgId ?? ''))) throw new BadRequestException({ error: 'workspace_and_org_required' });
    return { workspace_id: workspaceId, disposed: await disposeWorkspaceDatasets(getPool(), String(orgId), workspaceId) };
  }

  @Get('catalog')
  async catalog(
    @Headers('x-org-id') orgId?: string,
    @Headers('x-connection-mode') connectionMode?: string,
    @Query('workspace_id') workspaceId?: string,
  ) {
    const mode = resolveConnectionMode(connectionMode, 'synthetic-data-service');
    if (!mode.ok) return { error: mode.error, detail: mode.detail };
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const personCount = workspaceId
      ? await pool.query(
          `SELECT count(*)::int AS n FROM synthetic_parties
           WHERE org_id = $1 AND party_type_code = 'PERSON' AND deleted_at IS NULL
             AND metadata->>'workspace_id' = $2`,
          [org, workspaceId],
        )
      : await pool.query(
          `SELECT count(*)::int AS n FROM synthetic_parties
           WHERE org_id = $1 AND party_type_code = 'PERSON' AND deleted_at IS NULL
             AND (metadata->>'workspace_id' IS NULL OR metadata->>'workspace_id' = '')`,
          [org],
        );
    const [merchants, meta] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS n FROM merchants WHERE org_id = $1 AND deleted_at IS NULL`,
        [org],
      ),
      pool.query(
        `SELECT code, label, metadata FROM type_definition
         WHERE domain = 'dataset_catalogue' AND active = true ORDER BY sort_order`,
      ),
    ]);
    const customers = personCount;
    const bankStats = await fetchBankJson('/stats', org);
    const bankAccounts =
      typeof bankStats.bank_accounts === 'number' ? bankStats.bank_accounts : 0;
    const transactions =
      typeof bankStats.transactions === 'number' ? bankStats.transactions : 0;
    const counts: Record<string, number> = {
      synthetic_customers: customers.rows[0].n,
      bank_accounts: bankAccounts,
      merchants: merchants.rows[0].n,
      transactions,
    };
    let workspaceState: Array<Record<string, unknown>> = [];
    if (workspaceId) {
      const ws = await pool.query(
        `SELECT dataset_slug, seed_version, seed_fingerprint, row_count, reset_count, last_reset_at
         FROM workspace_dataset_state
         WHERE org_id = $1 AND workspace_id = $2 AND deleted_at IS NULL`,
        [org, workspaceId],
      );
      workspaceState = ws.rows;
    }
    const bySlug = new Map(meta.rows.map((r: { code: string; label: string; metadata: Record<string, unknown> }) => [r.code, r]));
    const datasets = Object.keys(counts).map((slug) => {
      const row = bySlug.get(slug);
      const m = (row?.metadata || {}) as Record<string, unknown>;
      const state = workspaceState.find((s) => s.dataset_slug === slug);
      return {
        slug,
        name: row?.label || slug,
        rows: counts[slug],
        version: m.version || null,
        owner_service: m.owner_service || null,
        provenance: m.provenance || null,
        schema_summary: m.schema_summary || null,
        scenarios: m.scenarios || [],
        limitations: m.limitations || [],
        access_method: m.access_method || null,
        export_allowed: m.export_allowed === true,
        reset_behaviour: m.reset_behaviour || null,
        workspace_scope: m.workspace_scope || null,
        contains_real_identity_data: m.contains_real_identity_data === true,
        workspace: state
          ? {
              seed_version: state.seed_version,
              seed_fingerprint: state.seed_fingerprint,
              reset_count: state.reset_count,
              last_reset_at: state.last_reset_at,
            }
          : null,
      };
    });
    return {
      datasets,
      bank_stats_error: bankStats.error || null,
      ...mode.stamp,
    };
  }

  /** Reproduce a documented scenario label for one dataset (G-064 acceptance). */
  @Get('catalog/:slug')
  async catalogOne(
    @Param('slug') slug: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-connection-mode') connectionMode?: string,
    @Query('workspace_id') workspaceId?: string,
  ) {
    const mode = resolveConnectionMode(connectionMode, 'synthetic-data-service');
    if (!mode.ok) return { error: mode.error, detail: mode.detail };
    const all = await this.catalog(orgId, connectionMode, workspaceId);
    if ('error' in (all as { error?: string })) return all;
    const dataset = (all as { datasets: Array<{ slug: string }> }).datasets.find((d) => d.slug === slug);
    if (!dataset) return { error: 'dataset_not_found', slug };
    return { dataset, ...mode.stamp };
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

  /** DL-2: soft-delete a synthetic party (idempotent) and return a tombstone ref hash. */
  @Delete('subjects/party/:id')
  async deletePartySubject(
    @Param('id') id: string,
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const tombstoneRef = createHash('sha256').update(`party:${id}`).digest('hex');
    const result = await pool.query(
      `UPDATE synthetic_parties SET deleted_at = COALESCE(deleted_at, now()), display_name = 'REDACTED', external_ref = 'REDACTED', metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{tombstone_ref}', to_jsonb($2::text)) WHERE id = $1 AND org_id = $3`,
      [id, tombstoneRef, org],
    );
    if (!result.rowCount) {
      return { deleted: false, error: 'not_found', tombstone_ref: null };
    }
    return { deleted: true, tombstone_ref: `sha256:${tombstoneRef}` };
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
