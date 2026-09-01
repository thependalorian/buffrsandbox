import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Headers,
  Query,
  Module,
} from '@nestjs/common';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

const UPSTREAM_TEAMS = process.env.UPSTREAM_HACKATHON_TEAMS || 'http://127.0.0.1:3018';
const UPSTREAM_JUDGING = process.env.UPSTREAM_HACKATHON_JUDGING || 'http://127.0.0.1:3020';

/**
 * Owns: hackathon_events, hackathon_event_status_log, hackathon_event_announcements,
 * hackathon_event_surveys, hackathon_event_survey_status_log, hackathon_survey_responses,
 * hackathon_prizes, hackathon_sponsors, hackathon_event_schedule,
 * hackathon_automated_screening, hackathon_venue_tokens.
 *
 * hackathon_judging_criteria and hackathon_judges are owned by
 * hackathon-judging-service, not here — this file used to also write them, which
 * violated the "one writer per table family" rule (two independently-reachable
 * gateway prefixes writing the same tables with no coordination). Fixed 2026-09-01:
 * removed from this service; hackathon-judging-service is now the sole writer.
 *
 * One of 4 services split out of the original hackathon-service (see
 * docs/service-boundaries.md) — hackathon-team-service, hackathon-submission-service,
 * hackathon-judging-service own the rest. Trade-off worth noting: the original
 * hackathon-service's `GET /events/:id` aggregated criteria/judges/team-count in one SQL
 * join; those tables now belong to other services, so this endpoint no longer aggregates
 * them — a client wanting that view calls each service directly instead of getting it in
 * one response.
 */
const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['REGISTRATION_OPEN'],
  REGISTRATION_OPEN: ['REGISTRATION_CLOSED'],
  REGISTRATION_CLOSED: ['ACTIVE'],
  ACTIVE: ['SUBMISSIONS_CLOSED'],
  SUBMISSIONS_CLOSED: ['JUDGING'],
  JUDGING: ['COMPLETED'],
  COMPLETED: [],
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
      name: string;
      slug: string;
      description?: string;
      theme?: string;
      theme_description?: string;
      start_date?: string;
      end_date?: string;
      timezone?: string;
      registration_deadline?: string;
      max_teams?: number;
      max_members_per_team?: number;
      min_members_per_team?: number;
      allow_individuals?: boolean;
      status?: string;
      judging_groups?: Record<string, unknown>[];
      prizes?: Record<string, unknown>[];
      mentors?: Record<string, unknown>[];
      sponsors?: Record<string, unknown>[];
      schedule?: Record<string, unknown>[];
      automated_screening?: Record<string, unknown>;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_events (id, org_id, slug, title, challenge_brief, status, starts_at, ends_at, max_teams, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        org,
        body.slug,
        body.name,
        body.description || null,
        body.status || 'DRAFT',
        body.start_date || null,
        body.end_date || null,
        body.max_teams || null,
        JSON.stringify({
          theme: body.theme,
          theme_description: body.theme_description,
          timezone: body.timezone,
          registration_deadline: body.registration_deadline,
          max_members_per_team: body.max_members_per_team,
          min_members_per_team: body.min_members_per_team,
          allow_individuals: body.allow_individuals,
          judging_groups: body.judging_groups,
          prizes: body.prizes,
          mentors: body.mentors,
          sponsors: body.sponsors,
          schedule: body.schedule,
          automated_screening: body.automated_screening,
        }),
      ],
    );
    await pool.query(
      `INSERT INTO hackathon_event_status_log (status_log_id, org_id, event_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, $4, 'created')`,
      [randomUUID(), org, id, body.status || 'DRAFT'],
    );
    return { id, status: body.status || 'DRAFT', slug: body.slug, title: body.name };
  }

  @Get('events/:id')
  async eventDetail(@Param('id') id: string) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT * FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    return event.rows[0];
  }

  @Post('events/:id/transition')
  async transitionEvent(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string },
  ) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
    await pool.query(
      `UPDATE hackathon_events SET status = $1, updated_at = now() WHERE id = $2`,
      [body.status, id],
    );
    return { id, status: body.status };
  }

  @Post('events/:id/announcements')
  async postAnnouncement(
    @Param('id') id: string,
    @Body() body: { author_user_id: string; title: string; body: string },
  ) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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

  /** Was missing entirely — the frontend's /survey route (apps/web) had no way
   *  to find an event's survey without already knowing its id, since every
   *  other survey route is id-keyed. Matches listAnnouncements' shape above. */
  @Get('events/:id/surveys')
  async listSurveys(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, title, status, questions, created_at FROM hackathon_event_surveys
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [id],
    );
    return { event_id: id, surveys: rows };
  }

  @Post('events/:id/surveys')
  async createSurvey(
    @Param('id') id: string,
    @Body() body: { title: string; questions?: Record<string, unknown>[] },
  ) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
  async transitionSurvey(
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string },
  ) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM hackathon_event_surveys WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
    await pool.query(
      `UPDATE hackathon_event_surveys SET status = $1, updated_at = now() WHERE id = $2`,
      [body.status, id],
    );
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
    const survey = await pool.query(
      `SELECT org_id, status FROM hackathon_event_surveys WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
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
      [
        responseId,
        survey.rows[0].org_id,
        id,
        body.respondent_user_id,
        body.respondent_role,
        JSON.stringify(body.answers || {}),
      ],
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

  @Post('events/:id/prizes')
  async addPrize(
    @Param('id') id: string,
    @Body() body: { place: number | null; amount: number; currency_code?: string; description: string },
  ) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    const prizeId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_prizes (id, org_id, event_id, place, amount, currency_code, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [prizeId, event.rows[0].org_id, id, body.place, body.amount, body.currency_code || 'NAD', body.description],
    );
    return { id: prizeId, event_id: id };
  }

  @Get('events/:id/prizes')
  async listPrizes(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, place, amount, currency_code, description FROM hackathon_prizes
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY place`,
      [id],
    );
    return { event_id: id, prizes: rows };
  }

  @Post('events/:id/sponsors')
  async addSponsor(
    @Param('id') id: string,
    @Body() body: { name: string; logo_url?: string; booth_id?: string },
  ) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    const sponsorId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_sponsors (id, org_id, event_id, name, logo_url, booth_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [sponsorId, event.rows[0].org_id, id, body.name, body.logo_url || null, body.booth_id || null],
    );
    return { id: sponsorId, event_id: id };
  }

  @Get('events/:id/sponsors')
  async listSponsors(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, name, logo_url, booth_id FROM hackathon_sponsors
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY name`,
      [id],
    );
    return { event_id: id, sponsors: rows };
  }

  @Post('events/:id/schedule')
  async addScheduleItem(
    @Param('id') id: string,
    @Body() body: { day: number; time: string; event: string },
  ) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    const itemId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_event_schedule (id, org_id, event_id, day, time, event)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [itemId, event.rows[0].org_id, id, body.day, body.time, body.event],
    );
    return { id: itemId, event_id: id };
  }

  @Get('events/:id/schedule')
  async listSchedule(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, day, time, event FROM hackathon_event_schedule
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY day, time`,
      [id],
    );
    return { event_id: id, schedule: rows };
  }

  @Post('events/:id/venue-tokens')
  async issueVenueToken(
    @Param('id') id: string,
    @Body() body: { sub: string; role?: string; exp: number; spectate?: boolean },
    @Headers('x-user-id') assignerUserId?: string,
    @Headers('x-org-id') callerOrgId?: string,
  ) {
    const pool = getPool();
    const event = await pool.query(
      `SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (event.rowCount === 0) {
      return { error: 'event_not_found' };
    }
    // Real server-side role derivation (2026-09-01) — a prior version trusted
    // whatever `role` the client sent verbatim, with zero validation. That
    // was a real privilege-escalation gap: any request could claim
    // `role: 'ORGANIZER'` (unlocking venue moderation/mute/kick) or
    // `role: 'JUDGE'` (unlocking the restricted Brandberg room) regardless of
    // whether the caller actually held either duty for this event — the only
    // thing standing between "any demo persona" and full organizer/judge
    // power was a client-side mapping (VENUE_ROLE_BY_PERSONA_ROLE in
    // apps/web/app/hackathons/page.tsx), which doesn't stop a direct request
    // to this endpoint at all. `body.role` is now ignored for role
    // assignment — every role below is checked against real data, same
    // "never trust the client's own claim" pattern as venue-websocket-service's
    // RESTRICTED_ROOMS and movement validation.
    let role = 'PARTICIPANT';
    const [judgesRes, mentorsRes] = await Promise.all([
      fetch(`${UPSTREAM_JUDGING}/events/${id}/judges`).then((r) => (r.ok ? r.json() : { judges: [] })).catch(() => ({ judges: [] })),
      fetch(`${UPSTREAM_TEAMS}/events/${id}/mentors`).then((r) => (r.ok ? r.json() : { mentors: [] })).catch(() => ({ mentors: [] })),
    ]);
    const isJudge = ((judgesRes as { judges?: Array<{ user_id: string }> }).judges || []).some((j) => j.user_id === body.sub);
    const isMentor = ((mentorsRes as { mentors?: Array<{ user_id: string }> }).mentors || []).some((m) => m.user_id === body.sub);
    if (isJudge) {
      role = 'JUDGE';
    } else if (isMentor) {
      role = 'MENTOR';
    } else if (callerOrgId && callerOrgId === event.rows[0].org_id) {
      // Same org as the event's host — a real, if coarse, organizer signal;
      // this codebase has no dedicated "hackathon_organizers" table, so this
      // mirrors the same org-membership check already used for judge/mentor
      // assignment authorization elsewhere in this service family.
      role = 'ORGANIZER';
    } else if (body.spectate) {
      // Real spectator role (2026-09-01, closing the gap flagged in
      // apps/web's useVenue.ts). Unlike `body.role`, honoring a client's
      // `spectate` flag is safe to trust: it can only ever DOWNGRADE a caller
      // to a strictly less privileged, read-only role, never escalate one —
      // the opposite direction of the exploit this endpoint was fixed
      // against above. Judges/mentors/organizers keep their real role even
      // if they land on /spectate; only a plain participant becomes a
      // SPECTATOR. venue-websocket-service rejects move/interact/chat/
      // media-toggle for this role server-side (RESTRICTED_ROOMS-style
      // enforcement, not just the client's own readOnly suppression).
      role = 'SPECTATOR';
    }

    // Real team_id resolution (2026-09-01) — reuses the same real
    // GET events/:id/my-team this pass already added to
    // hackathon-team-service for ChatOverlay's Team tab. Never
    // client-asserted: this is the server looking up the caller's own real
    // membership, the only way team_id ends up on a venue token — exactly
    // the same "never trust the client's own claim" pattern as role above.
    // Used by venue-websocket-service to derive a private per-team room key
    // (`team-room:{team_id}`) instead of a fixed, unlocked named room.
    let teamId: string | null = null;
    try {
      const teamRes = await fetch(`${UPSTREAM_TEAMS}/events/${id}/my-team?user_id=${encodeURIComponent(body.sub)}`);
      if (teamRes.ok) {
        const teamData = (await teamRes.json()) as { team?: { id: string } | null };
        teamId = teamData.team?.id || null;
      }
    } catch {
      teamId = null;
    }

    const tokenId = randomUUID();
    // Opaque bearer token, hashed at rest — same pattern as identity-service's
    // session tokens and api_keys (sha256(token) stored, raw token returned once).
    // A previous version of this endpoint built a JWT-*shaped* object and never
    // actually signed it (no jsonwebtoken dependency anywhere in this codebase) —
    // that was a real, exploitable gap: the "token" was just a JSON blob a client
    // could forge by hand. Fixed 2026-09-01 (schema `0062`).
    const rawToken = randomBytes(24).toString('base64url');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const payload = {
      sub: body.sub,
      event_id: id,
      role,
      team_id: teamId,
      exp: body.exp,
      iat: Math.floor(Date.now() / 1000),
      jti: tokenId,
    };
    await pool.query(
      `INSERT INTO hackathon_venue_tokens (id, org_id, event_id, user_id, role, team_id, payload, token_hash, expires_at, issued_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, to_timestamp($9), $10)`,
      [
        tokenId,
        event.rows[0].org_id,
        id,
        body.sub,
        role,
        teamId,
        JSON.stringify(payload),
        tokenHash,
        body.exp,
        assignerUserId || null,
      ],
    );
    return { token_id: tokenId, event_id: id, role, team_id: teamId, token: rawToken, expires_at: new Date(body.exp * 1000).toISOString() };
  }

  /** Verifies a raw venue token the same way identity-service verifies a session
   *  token — called by venue-websocket-service on `join` instead of trusting a
   *  client-asserted userId/eventId/role. */
  @Get('venue-tokens/verify')
  async verifyVenueToken(@Query('token') token?: string) {
    if (!token) {
      return { error: 'token_required' };
    }
    const pool = getPool();
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const { rows } = await pool.query(
      `SELECT event_id, user_id, role, team_id, expires_at FROM hackathon_venue_tokens
       WHERE token_hash = $1 AND deleted_at IS NULL AND expires_at > now()`,
      [tokenHash],
    );
    if (rows.length === 0) {
      return { error: 'invalid_or_expired_venue_token' };
    }
    return { valid: true, event_id: rows[0].event_id, user_id: rows[0].user_id, role: rows[0].role, team_id: rows[0].team_id };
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
