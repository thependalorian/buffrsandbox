import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

/**
 * Owns: hackathon_events, hackathon_event_status_log, hackathon_event_announcements,
 * hackathon_event_surveys, hackathon_event_survey_status_log, hackathon_survey_responses.
 *
 * One of 4 services split out of the original hackathon-service (see
 * docs/service-boundaries.md) — hackathon-team-service, hackathon-submission-service,
 * hackathon-judging-service own the rest. Trade-off worth noting: the original
 * hackathon-service's `GET /events/:id` aggregated criteria/judges/team-count in one SQL
 * join; those tables now belong to other services, so this endpoint no longer aggregates
 * them — a client wanting that view calls each service directly. That's the real cost of
 * the split, not hidden here.
 */
const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['OPEN'],
  OPEN: ['JUDGING'],
  JUDGING: ['CLOSED'],
  CLOSED: [],
};
const SURVEY_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['OPEN'],
  OPEN: ['CLOSED'],
  CLOSED: [],
};
const SURVEY_RESPONDENT_ROLES = ['PARTICIPANT', 'MENTOR', 'JUDGE', 'OBSERVER'];

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'hackathon-event-service', port: 3011 };
  }

  @Get('events')
  async listEvents(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = status
      ? await pool.query(
          `SELECT id, org_id, slug, title, status, starts_at, ends_at, max_teams, created_at
           FROM hackathon_events WHERE org_id = $1 AND status = $2 AND deleted_at IS NULL
           ORDER BY created_at DESC`,
          [org, status],
        )
      : await pool.query(
          `SELECT id, org_id, slug, title, status, starts_at, ends_at, max_teams, created_at
           FROM hackathon_events WHERE org_id = $1 AND deleted_at IS NULL
           ORDER BY created_at DESC`,
          [org],
        );
    return { events: rows };
  }

  @Post('events')
  async createEvent(
    @Body()
    body: {
      title: string;
      slug: string;
      challenge_brief?: string;
      starts_at?: string;
      ends_at?: string;
      max_teams?: number;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_events (id, org_id, slug, title, challenge_brief, status, starts_at, ends_at, max_teams)
       VALUES ($1, $2, $3, $4, $5, 'DRAFT', $6, $7, $8)`,
      [id, org, body.slug, body.title, body.challenge_brief || null, body.starts_at || null, body.ends_at || null, body.max_teams || null],
    );
    await pool.query(
      `INSERT INTO hackathon_event_status_log (status_log_id, org_id, event_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'DRAFT', slug: body.slug, title: body.title };
  }

  @Get('events/:id')
  async eventDetail(@Param('id') id: string) {
    const pool = getPool();
    const event = await pool.query(`SELECT * FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    return event.rows[0];
  }

  @Post('events/:id/transition')
  async transitionEvent(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = VALID_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO hackathon_event_status_log (status_log_id, org_id, event_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    await pool.query(`UPDATE hackathon_events SET status = $1, updated_at = now() WHERE id = $2`, [body.status, id]);
    return { id, status: body.status };
  }

  @Post('events/:id/announcements')
  async postAnnouncement(
    @Param('id') id: string,
    @Body() body: { author_user_id: string; title: string; body: string },
  ) {
    const pool = getPool();
    const event = await pool.query(`SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    const announcementId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_event_announcements (id, org_id, event_id, author_user_id, title, body)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [announcementId, event.rows[0].org_id, id, body.author_user_id, body.title, body.body],
    );
    return { id: announcementId, event_id: id, title: body.title };
  }

  @Get('events/:id/announcements')
  async listAnnouncements(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, author_user_id, title, body, created_at FROM hackathon_event_announcements
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [id],
    );
    return { event_id: id, announcements: rows };
  }

  @Post('events/:id/surveys')
  async createSurvey(
    @Param('id') id: string,
    @Body() body: { title: string; questions?: Record<string, unknown>[] },
  ) {
    const pool = getPool();
    const event = await pool.query(`SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    const surveyId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_event_surveys (id, org_id, event_id, title, questions, status)
       VALUES ($1, $2, $3, $4, $5, 'DRAFT')`,
      [surveyId, event.rows[0].org_id, id, body.title, JSON.stringify(body.questions || [])],
    );
    await pool.query(
      `INSERT INTO hackathon_event_survey_status_log (status_log_id, org_id, survey_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), event.rows[0].org_id, surveyId],
    );
    return { id: surveyId, event_id: id, title: body.title, status: 'DRAFT' };
  }

  @Post('surveys/:id/transition')
  async transitionSurvey(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM hackathon_event_surveys WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'survey_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = SURVEY_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO hackathon_event_survey_status_log (status_log_id, org_id, survey_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    await pool.query(`UPDATE hackathon_event_surveys SET status = $1, updated_at = now() WHERE id = $2`, [body.status, id]);
    return { id, status: body.status };
  }

  @Post('surveys/:id/responses')
  async submitSurveyResponse(
    @Param('id') id: string,
    @Body() body: { respondent_user_id: string; respondent_role: string; answers?: Record<string, unknown> },
  ) {
    if (!SURVEY_RESPONDENT_ROLES.includes(body.respondent_role)) {
      return { error: 'invalid_respondent_role', valid: SURVEY_RESPONDENT_ROLES };
    }
    const pool = getPool();
    const survey = await pool.query(`SELECT org_id, status FROM hackathon_event_surveys WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (survey.rowCount === 0) {
      return { error: 'survey_not_found' };
    }
    if (survey.rows[0].status !== 'OPEN') {
      return { error: 'survey_not_open', status: survey.rows[0].status };
    }
    const responseId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_survey_responses (id, org_id, survey_id, respondent_user_id, respondent_role, answers)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (survey_id, respondent_user_id) DO UPDATE SET
         answers = EXCLUDED.answers, respondent_role = EXCLUDED.respondent_role, submitted_at = now()`,
      [responseId, survey.rows[0].org_id, id, body.respondent_user_id, body.respondent_role, JSON.stringify(body.answers || {})],
    );
    return { survey_id: id, respondent_user_id: body.respondent_user_id };
  }

  @Get('surveys/:id/responses')
  async listSurveyResponses(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT respondent_user_id, respondent_role, answers, submitted_at FROM hackathon_survey_responses
       WHERE survey_id = $1 AND deleted_at IS NULL ORDER BY submitted_at`,
      [id],
    );
    return { survey_id: id, responses: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3011, '0.0.0.0');
  console.log('hackathon-event-service listening on 3011');
}
bootstrap();
