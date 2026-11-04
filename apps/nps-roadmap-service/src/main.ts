import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { createTenantMiddleware } from '@buffrsandbox/auth';

/**
 * NPS 2030 roadmap ritual — B12 / masterclass §107. Owns nps_roadmap_*.
 * Every quarterly review must include INTEROPERABILITY + RESILIENCE + INCLUSION.
 * Themes from type_definition nps_2030_theme. Never auto-licence.
 */
const SERVICE_NAME = 'nps-roadmap-service';
const PORT = Number(process.env.PORT) || 3037;
const REQUIRED_KINDS = ['INTEROPERABILITY', 'RESILIENCE', 'INCLUSION'] as const;
const THEMES = [
  'USER_CENTRICITY',
  'TRUST_RESILIENCE',
  'DIGITAL_ENABLEMENT',
  'STRATEGIC_FORESIGHT',
  'KNOWLEDGE_COMMUNITIES',
] as const;


@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      role: 'NPS_2030_ROADMAP_RITUAL',
      required_capability_kinds: REQUIRED_KINDS,
      themes: THEMES,
      note: 'Governance cadence — not a BoN filing',
    };
  }

  @Get('themes')
  themes() {
    return { themes: THEMES, source: 'type_definition.nps_2030_theme' };
  }

  @Post('reviews')
  async createReview(
    @Body()
    body: {
      period_label: string;
      title: string;
      summary?: string;
      commitments?: Array<{
        theme_code: string;
        capability_kind_code: string;
        title: string;
        kpi_summary?: string;
        evidence_pack_id?: string;
      }>;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    if (!body.period_label || !body.title) {
      return { error: 'period_label_and_title_required' };
    }
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const pool = getPool();
    try {
      await pool.query(
        `INSERT INTO nps_roadmap_reviews
           (id, org_id, period_label, status, title, summary, hitl_approved)
         VALUES ($1,$2,$3,'DRAFT',$4,$5,false)`,
        [id, org, body.period_label, body.title, body.summary || null],
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes('uq_nps_roadmap_reviews_org_period')) {
        return { error: 'period_already_exists', period_label: body.period_label };
      }
      throw e;
    }
    await pool.query(
      `INSERT INTO nps_roadmap_review_status_log
         (status_log_id, org_id, review_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,NULL,'DRAFT','created')`,
      [randomUUID(), org, id],
    );

    for (const c of body.commitments || []) {
      if (!THEMES.includes(c.theme_code as (typeof THEMES)[number])) {
        return { error: 'invalid_theme_code', allowed: THEMES, review_id: id };
      }
      if (!REQUIRED_KINDS.includes(c.capability_kind_code as (typeof REQUIRED_KINDS)[number])) {
        return {
          error: 'invalid_capability_kind_code',
          allowed: REQUIRED_KINDS,
          review_id: id,
        };
      }
      await pool.query(
        `INSERT INTO nps_roadmap_commitments
           (id, org_id, review_id, theme_code, capability_kind_code, title, kpi_summary, evidence_pack_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          randomUUID(),
          org,
          id,
          c.theme_code,
          c.capability_kind_code,
          c.title,
          c.kpi_summary || null,
          c.evidence_pack_id || null,
        ],
      );
    }

    return {
      id,
      status: 'DRAFT',
      period_label: body.period_label,
      note: 'Add commitments for INTEROPERABILITY, RESILIENCE, INCLUSION before ready',
    };
  }

  @Post('reviews/:id/commitments')
  async addCommitment(
    @Param('id') id: string,
    @Body()
    body: {
      theme_code: string;
      capability_kind_code: string;
      title: string;
      kpi_summary?: string;
      evidence_pack_id?: string;
    },
    @Headers('x-org-id') orgIdHdr?: string,
  ) {
    if (!body.title || !body.theme_code || !body.capability_kind_code) {
      return { error: 'theme_capability_and_title_required' };
    }
    if (!THEMES.includes(body.theme_code as (typeof THEMES)[number])) {
      return { error: 'invalid_theme_code', allowed: THEMES };
    }
    if (!REQUIRED_KINDS.includes(body.capability_kind_code as (typeof REQUIRED_KINDS)[number])) {
      return { error: 'invalid_capability_kind_code', allowed: REQUIRED_KINDS };
    }
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const r = await getPool().query(
      `SELECT status FROM nps_roadmap_reviews WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (r.rows.length === 0) return { error: 'review_not_found' };
    if (r.rows[0].status !== 'DRAFT') {
      return { error: 'commitments_only_on_draft', status: r.rows[0].status };
    }
    const cid = randomUUID();
    await getPool().query(
      `INSERT INTO nps_roadmap_commitments
         (id, org_id, review_id, theme_code, capability_kind_code, title, kpi_summary, evidence_pack_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        cid,
        org,
        id,
        body.theme_code,
        body.capability_kind_code,
        body.title,
        body.kpi_summary || null,
        body.evidence_pack_id || null,
      ],
    );
    return { id: cid, review_id: id };
  }

  @Get('reviews')
  async listReviews(@Headers('x-org-id') orgIdHdr?: string) {
    const { rows } = await getPool().query(
      `SELECT id, period_label, status, title, hitl_approved, created_at
       FROM nps_roadmap_reviews
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgIdHdr || PLATFORM_OPERATOR_ORG_ID],
    );
    return { reviews: rows };
  }

  @Get('reviews/:id')
  async getReview(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT * FROM nps_roadmap_reviews WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'review_not_found' };
    const commitments = await pool.query(
      `SELECT id, theme_code, capability_kind_code, title, kpi_summary, evidence_pack_id, created_at
       FROM nps_roadmap_commitments WHERE review_id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    const kinds = new Set(commitments.rows.map((c) => c.capability_kind_code));
    const missing = REQUIRED_KINDS.filter((k) => !kinds.has(k));
    return {
      review: rows[0],
      commitments: commitments.rows,
      ritual_complete: missing.length === 0,
      missing_capability_kinds: missing,
    };
  }

  @Post('reviews/:id/ready')
  async ready(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const detail = await this.getReview(id, org);
    if ('error' in detail) return detail;
    if (!detail.ritual_complete) {
      return {
        error: 'ritual_incomplete',
        missing_capability_kinds: detail.missing_capability_kinds,
        note: '§107: every quarterly roadmap needs interoperability, resilience, inclusion',
      };
    }
    if (detail.review.status !== 'DRAFT') {
      return { error: 'invalid_transition', current_status: detail.review.status };
    }
    await getPool().query(
      `INSERT INTO nps_roadmap_review_status_log
         (status_log_id, org_id, review_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,'DRAFT','IN_REVIEW','ready_for_hitl')`,
      [randomUUID(), org, id],
    );
    await getPool().query(
      `UPDATE nps_roadmap_reviews SET status = 'IN_REVIEW', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    return { id, status: 'IN_REVIEW' };
  }

  @Post('reviews/:id/hitl-approve')
  async hitlApprove(@Param('id') id: string, @Headers('x-org-id') orgIdHdr?: string) {
    const org = orgIdHdr || PLATFORM_OPERATOR_ORG_ID;
    const r = await getPool().query(
      `SELECT status FROM nps_roadmap_reviews WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (r.rows.length === 0) return { error: 'review_not_found' };
    if (r.rows[0].status !== 'IN_REVIEW') {
      return { error: 'invalid_transition', current_status: r.rows[0].status, expected: 'IN_REVIEW' };
    }
    await getPool().query(
      `INSERT INTO nps_roadmap_review_status_log
         (status_log_id, org_id, review_id, old_status, new_status, reason)
       VALUES ($1,$2,$3,'IN_REVIEW','APPROVED','hitl_approve')`,
      [randomUUID(), org, id],
    );
    await getPool().query(
      `UPDATE nps_roadmap_reviews
       SET status = 'APPROVED', hitl_approved = true, updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    return {
      id,
      status: 'APPROVED',
      note: 'Sandbox HITL only — not a BoN NPS 2030 filing or licence',
    };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('nps-roadmap-service');

async function bootstrap() {
  enforceBootGuard('nps-roadmap-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'nps-roadmap-service');
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  app.enableCors(corsOptions());
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
