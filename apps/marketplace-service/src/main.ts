import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';

const LISTING_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['PUBLISHED'],
  PUBLISHED: ['ARCHIVED'],
  ARCHIVED: [],
};

type OpenApiSpecShape = { paths?: Record<string, unknown>; openapi?: string; swagger?: string };

/** Structural validation only — confirms the document parses and declares paths, not
 *  full JSON Schema conformance. Real enough to catch "no spec"/"broken spec"/"not
 *  actually OpenAPI", which is the gap docs/prd.md names (#3). */
function validateOpenApiDocument(doc: unknown): { status: string; specFormat: string | null; pathCount: number; findings: Record<string, unknown> } {
  if (!doc || typeof doc !== 'object') {
    return { status: 'INVALID', specFormat: null, pathCount: 0, findings: { reason: 'not_a_json_object' } };
  }
  const spec = doc as OpenApiSpecShape;
  const specFormat = spec.openapi ? 'OPENAPI3' : spec.swagger ? 'SWAGGER2' : null;
  if (!specFormat) {
    return { status: 'INVALID', specFormat: null, pathCount: 0, findings: { reason: 'missing_openapi_or_swagger_version_field' } };
  }
  if (!spec.paths || typeof spec.paths !== 'object' || Object.keys(spec.paths).length === 0) {
    return { status: 'INVALID', specFormat, pathCount: 0, findings: { reason: 'no_paths_declared' } };
  }
  return { status: 'VALID', specFormat, pathCount: Object.keys(spec.paths).length, findings: {} };
}

function evaluateConformance(
  paths: string[],
  requiredSubstrings: string[],
): { status: string; matched: string[]; missing: string[] } {
  const matched = requiredSubstrings.filter((needle) => paths.some((p) => p.includes(needle)));
  const missing = requiredSubstrings.filter((needle) => !matched.includes(needle));
  const status = missing.length === 0 ? 'PASS' : matched.length === 0 ? 'FAIL' : 'PARTIAL';
  return { status, matched, missing };
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'marketplace-service', port: 3009 };
  }

  @Get('listings')
  async listings(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = status
      ? await pool.query(
          `SELECT id, vendor_org_id, slug, title, category, status, created_at
           FROM marketplace_listings WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL ORDER BY created_at DESC`,
          [org, status],
        )
      : await pool.query(
          `SELECT id, vendor_org_id, slug, title, category, status, created_at
           FROM marketplace_listings WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
          [org],
        );
    return { listings: rows };
  }

  @Post('listings')
  async createListing(
    @Body() body: { title: string; slug: string; category: string; vendor_org_id?: string; openapi_uri?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO marketplace_listings (id, org_id, vendor_org_id, slug, title, category, status, openapi_uri)
       VALUES ($1, $2, $3, $4, $5, $6, 'DRAFT', $7)`,
      [id, org, body.vendor_org_id || org, body.slug, body.title, body.category, body.openapi_uri || null],
    );
    await pool.query(
      `INSERT INTO marketplace_listing_status_log (status_log_id, org_id, listing_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, org_id: org, status: 'DRAFT', slug: body.slug, title: body.title, category: body.category };
  }

  @Post('listings/:id/transition')
  async transitionListing(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM marketplace_listings WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = LISTING_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO marketplace_listing_status_log (status_log_id, org_id, listing_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    await pool.query(`UPDATE marketplace_listings SET status = $1, updated_at = now() WHERE id = $2`, [body.status, id]);
    return { id, status: body.status };
  }

  @Post('listings/:id/test-in-sandbox')
  async testInSandbox(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const listing = await pool.query(`SELECT id FROM marketplace_listings WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const upstream = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';
    try {
      const r = await fetch(`${upstream}/`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-org-id': orgId || PLATFORM_OPERATOR_ORG_ID },
        body: JSON.stringify({ listing_id: id }),
      });
      const workspace = await r.json();
      return { listing_id: id, workspace };
    } catch (e: unknown) {
      const detail = e instanceof Error ? e.message : String(e);
      return { error: 'upstream_unavailable', detail };
    }
  }

  /** OpenAPI rendering/validation on a listing's declared spec (docs/prd.md gap #3). */
  @Post('listings/:id/openapi/validate')
  async validateListingOpenApi(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const listing = await pool.query(
      `SELECT org_id, openapi_uri FROM marketplace_listings WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const org = listing.rows[0].org_id || orgId || PLATFORM_OPERATOR_ORG_ID;
    const uri: string | null = listing.rows[0].openapi_uri;
    let result: { status: string; specFormat: string | null; pathCount: number; findings: Record<string, unknown> };
    if (!uri) {
      result = { status: 'INVALID', specFormat: null, pathCount: 0, findings: { reason: 'no_openapi_uri_on_listing' } };
    } else {
      try {
        const r = await fetch(uri);
        if (!r.ok) {
          result = { status: 'UNREACHABLE', specFormat: null, pathCount: 0, findings: { http_status: r.status } };
        } else {
          const doc = await r.json();
          result = validateOpenApiDocument(doc);
        }
      } catch (e: unknown) {
        result = { status: 'UNREACHABLE', specFormat: null, pathCount: 0, findings: { detail: e instanceof Error ? e.message : String(e) } };
      }
    }
    const recordId = randomUUID();
    await pool.query(
      `INSERT INTO listing_openapi_validations (id, org_id, listing_id, status, spec_format, path_count, findings)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [recordId, org, id, result.status, result.specFormat, result.pathCount, JSON.stringify(result.findings)],
    );
    return { id: recordId, listing_id: id, status: result.status, spec_format: result.specFormat, path_count: result.pathCount, findings: result.findings };
  }

  @Get('listings/:id/openapi/validations')
  async listingOpenApiValidations(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, status, spec_format, path_count, findings, created_at
       FROM listing_openapi_validations WHERE listing_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 20`,
      [id],
    );
    return { listing_id: id, validations: rows };
  }

  /** Cross-vendor conformance testing against a category baseline (docs/prd.md gap #3):
   *  does this listing's declared OpenAPI spec cover the paths a vendor in this
   *  category is expected to expose (e.g. AIS needs /accounts, /transactions,
   *  /consents)? Baselines are config (type_definition), not code. */
  @Post('listings/:id/conformance-tests')
  async runConformanceTest(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const listing = await pool.query(
      `SELECT org_id, category, openapi_uri FROM marketplace_listings WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (listing.rowCount === 0) {
      return { error: 'listing_not_found' };
    }
    const { org_id: listingOrg, category, openapi_uri: uri } = listing.rows[0];
    const org = listingOrg || orgId || PLATFORM_OPERATOR_ORG_ID;

    const baseline = await pool.query(
      `SELECT metadata FROM type_definition
       WHERE domain = 'marketplace_conformance_baseline' AND code = $1 AND active = true`,
      [String(category || '').toUpperCase()],
    );
    if (baseline.rowCount === 0) {
      const recordId = randomUUID();
      await pool.query(
        `INSERT INTO listing_conformance_results
           (id, org_id, listing_id, category_code, status, required_paths_total, required_paths_matched, findings)
         VALUES ($1, $2, $3, $4, 'SKIPPED_NO_BASELINE', 0, 0, $5)`,
        [recordId, org, id, category || 'UNKNOWN', JSON.stringify({ reason: 'no_conformance_baseline_for_category' })],
      );
      return { id: recordId, listing_id: id, status: 'SKIPPED_NO_BASELINE', category };
    }
    const requiredSubstrings: string[] = baseline.rows[0].metadata?.required_path_substrings || [];

    let paths: string[] = [];
    let fetchError: string | null = null;
    if (uri) {
      try {
        const r = await fetch(uri);
        const doc = (await r.json()) as OpenApiSpecShape;
        paths = doc?.paths ? Object.keys(doc.paths) : [];
      } catch (e: unknown) {
        fetchError = e instanceof Error ? e.message : String(e);
      }
    } else {
      fetchError = 'no_openapi_uri_on_listing';
    }

    const evalResult = evaluateConformance(paths, requiredSubstrings);
    const status = fetchError ? 'FAIL' : evalResult.status;
    const findings = fetchError ? { reason: fetchError } : { matched: evalResult.matched, missing: evalResult.missing };
    const recordId = randomUUID();
    await pool.query(
      `INSERT INTO listing_conformance_results
         (id, org_id, listing_id, category_code, status, required_paths_total, required_paths_matched, findings)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [recordId, org, id, category, status, requiredSubstrings.length, evalResult.matched.length, JSON.stringify(findings)],
    );
    return {
      id: recordId,
      listing_id: id,
      category,
      status,
      required_paths_total: requiredSubstrings.length,
      required_paths_matched: evalResult.matched.length,
      findings,
    };
  }

  @Get('listings/:id/conformance-tests')
  async listConformanceResults(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, category_code, status, required_paths_total, required_paths_matched, findings, created_at
       FROM listing_conformance_results WHERE listing_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 20`,
      [id],
    );
    return { listing_id: id, results: rows };
  }

  @Get('scorecards')
  async scorecards(@Query('listing_id') listingId?: string) {
    const pool = getPool();
    const { rows } = listingId
      ? await pool.query(
          `SELECT id, listing_id, workspace_id, status, performance_score, security_score, compliance_score, cost_score, created_at
           FROM vendor_scorecards WHERE listing_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
          [listingId],
        )
      : await pool.query(
          `SELECT id, listing_id, workspace_id, status, performance_score, security_score, compliance_score, cost_score, created_at
           FROM vendor_scorecards WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 100`,
        );
    return { scorecards: rows };
  }

  @Post('scorecards')
  async createScorecard(
    @Body()
    body: {
      listing_id: string;
      workspace_id?: string;
      performance_score?: number;
      security_score?: number;
      compliance_score?: number;
      cost_score?: number;
      evidence?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO vendor_scorecards
         (id, org_id, listing_id, workspace_id, status, performance_score, security_score, compliance_score, cost_score, evidence)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5, $6, $7, $8, $9)`,
      [
        id,
        org,
        body.listing_id,
        body.workspace_id || null,
        body.performance_score ?? null,
        body.security_score ?? null,
        body.compliance_score ?? null,
        body.cost_score ?? null,
        JSON.stringify(body.evidence || {}),
      ],
    );
    return { id, listing_id: body.listing_id, status: 'DRAFT' };
  }

  @Get('challenges')
  async challenges(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await pool.query(
      `SELECT id, host_org_id, title, status, brief, created_at
       FROM corporate_challenges WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [org],
    );
    return { challenges: rows };
  }

  @Post('challenges')
  async createChallenge(@Body() body: { title: string; brief?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO corporate_challenges (id, org_id, host_org_id, title, status, brief)
       VALUES ($1, $2, $3, $4, 'OPEN', $5)`,
      [id, org, org, body.title, body.brief || null],
    );
    await pool.query(
      `INSERT INTO corporate_challenge_status_log (status_log_id, org_id, challenge_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'OPEN', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, host_org_id: org, title: body.title, status: 'OPEN' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  await app.listen(3009, '0.0.0.0');
  console.log('marketplace-service listening on 3009');
}
bootstrap();
