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
  Patch,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { subscribeEvents } from '@buffrsandbox/events';

/**
 * Owns: hackathon_teams, hackathon_team_members, hackathon_team_join_requests,
 * hackathon_mentors. One of 4 services split out of the original hackathon-service (see
 * docs/service-boundaries.md). Event ownership (org_id) now lives in
 * hackathon-event-service, so every write here first calls that service over HTTP to
 * validate the event and get its org_id — the original single-process SQL join is now a
 * network call, the real cost of the split.
 */
const JOIN_REQUEST_DECISIONS = ['ACCEPTED', 'DECLINED'];
const UPSTREAM_EVENTS = process.env.UPSTREAM_HACKATHON_EVENTS || 'http://127.0.0.1:3011';
const UPSTREAM_IDENTITY = process.env.UPSTREAM_IDENTITY || 'http://127.0.0.1:3001';

async function fetchEvent(id: string): Promise<{ org_id: string } | null> {
  try {
    const r = await fetch(`${UPSTREAM_EVENTS}/events/${id}`);
    if (!r.ok) return null;
    const data = (await r.json()) as { org_id?: string; error?: string };
    if (!data.org_id) return null;
    return { org_id: data.org_id };
  } catch {
    return null;
  }
}

async function isOrgMember(orgId: string, userId: string): Promise<boolean> {
  try {
    const r = await fetch(`${UPSTREAM_IDENTITY}/orgs/${orgId}`);
    if (!r.ok) return false;
    const data = (await r.json()) as { members?: { user_id: string }[] };
    return (data.members || []).some((m) => m.user_id === userId);
  } catch {
    return false;
  }
}

const FAULT_COVERAGE_BADGE_THRESHOLDS: Array<{ badge: string; distinctBehaviors: number }> = [
  { badge: 'FAULT_COVERAGE_GOLD', distinctBehaviors: 5 },
  { badge: 'FAULT_COVERAGE_SILVER', distinctBehaviors: 3 },
  { badge: 'FAULT_COVERAGE_BRONZE', distinctBehaviors: 1 },
];

/**
 * Subscriber for bank-simulator-service's `hackathon.fault_scenario.fired`
 * event (published over Redis pub/sub, @buffrsandbox/events) — this service
 * owns `gamification.hackathon_team_fault_coverage` and
 * `gamification.hackathon_badges` because it already owns `hackathon_teams`.
 * bank-simulator-service used to write these tables directly, a
 * table-ownership violation of the standing unbundle/decouple rule
 * (docs/service-boundaries.md); it now only publishes what happened.
 *
 * Badge-award logic: application code, never a database trigger (0056's own
 * migration comment explains why an earlier draft that did this via a
 * trigger was a standing-rule violation, corrected before it shipped).
 * Awards the highest threshold a team has reached, based on how many
 * DISTINCT fault-scenario codes (regardless of institution) the team has
 * successfully triggered — out of the 5 codes in `fault_scenario_code` (0058).
 */
async function onFaultScenarioFired(payload: { team_id?: string; institution?: string; error_behavior?: string }) {
  const { team_id: teamId, institution, error_behavior: errorBehavior } = payload;
  if (!teamId || !institution || !errorBehavior) return;
  const pool = getPool();
  await pool.query(
    `INSERT INTO gamification.hackathon_team_fault_coverage
       (id, org_id, team_id, institution, error_behavior, attempted, passed, attempt_count, last_attempted_at, first_passed_at)
     VALUES ($1, $2, $3, $4, $5, true, true, 1, now(), now())
     ON CONFLICT (team_id, institution, error_behavior) DO UPDATE SET
       attempted = true,
       passed = true,
       attempt_count = gamification.hackathon_team_fault_coverage.attempt_count + 1,
       last_attempted_at = now(),
       first_passed_at = COALESCE(gamification.hackathon_team_fault_coverage.first_passed_at, now())`,
    [randomUUID(), PLATFORM_OPERATOR_ORG_ID, teamId, institution, errorBehavior],
  );
  const { rows } = await pool.query(
    `SELECT count(DISTINCT error_behavior)::int AS n
     FROM gamification.hackathon_team_fault_coverage
     WHERE team_id = $1 AND passed = true AND deleted_at IS NULL`,
    [teamId],
  );
  const distinctPassed = rows[0]?.n || 0;
  const earned = FAULT_COVERAGE_BADGE_THRESHOLDS.find((t) => distinctPassed >= t.distinctBehaviors);
  if (!earned) return;
  const existing = await pool.query(
    `SELECT 1 FROM gamification.hackathon_badges WHERE team_id = $1 AND badge_type = $2`,
    [teamId, earned.badge],
  );
  if (existing.rowCount && existing.rowCount > 0) return;
  await pool.query(
    `INSERT INTO gamification.hackathon_badges (id, org_id, team_id, badge_type, metadata)
     VALUES ($1, $2, $3, $4, $5)`,
    [randomUUID(), PLATFORM_OPERATOR_ORG_ID, teamId, earned.badge, JSON.stringify({ distinct_behaviors_passed: distinctPassed })],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'hackathon-team-service', port: 3018 };
  }

  @Get('events/:id/teams')
  async listTeams(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, name, created_at FROM hackathon_teams WHERE event_id = $1 AND deleted_at IS NULL ORDER BY created_at`,
      [id],
    );
    return { event_id: id, teams: rows };
  }

  /** Real addition (2026-09-01, docs/hackathon-service-design.md Schema
   *  Reconciliation §4) — closes a genuine gap: Venue/ChatOverlay.tsx's Team
   *  tab was permanently disabled in the venue because nothing anywhere
   *  resolved "which team is the connected participant on" for this event.
   *  hackathon_team_members (0014) already has a real index on user_id, so
   *  this is one cheap query, not a new table. */
  @Get('events/:id/my-team')
  async myTeam(@Param('id') id: string, @Query('user_id') userId?: string) {
    if (!userId) {
      return { error: 'user_id_required' };
    }
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT t.id, t.name FROM hackathon_teams t
       JOIN hackathon_team_members m ON m.team_id = t.id AND m.deleted_at IS NULL
       WHERE t.event_id = $1 AND m.user_id = $2 AND t.deleted_at IS NULL
       LIMIT 1`,
      [id, userId],
    );
    return { event_id: id, team: rows[0] || null };
  }

  @Post('events/:id/teams')
  async createTeam(
    @Param('id') id: string,
    @Body()
    body: {
      name: string;
      member_user_ids?: string[];
      description?: string;
      skills_needed?: string[];
      project_category?: string;
      looking_for_members?: boolean;
      max_members?: number;
    },
  ) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    const pool = getPool();
    const teamId = randomUUID();
    const joinCode = `JOIN-${body.name.replace(/\s+/g, '-').toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
    await pool.query(
      `INSERT INTO hackathon_teams (id, org_id, event_id, name, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        teamId,
        event.org_id,
        id,
        body.name,
        JSON.stringify({
          description: body.description,
          skills_needed: body.skills_needed,
          project_category: body.project_category,
          looking_for_members: body.looking_for_members ?? true,
          max_members: body.max_members,
          join_code: joinCode,
        }),
      ],
    );
    for (const userId of body.member_user_ids || []) {
      await pool.query(
        `INSERT INTO hackathon_team_members (team_id, user_id, org_id, role) VALUES ($1, $2, $3, 'captain')
         ON CONFLICT (team_id, user_id) DO NOTHING`,
        [teamId, userId, event.org_id],
      );
    }
    return { id: teamId, event_id: id, name: body.name, join_code: joinCode };
  }

  @Get('teams/:teamId')
  async teamDetail(@Param('teamId') teamId: string) {
    const pool = getPool();
    const team = await pool.query(
      `SELECT id, org_id, event_id, name, metadata, created_at FROM hackathon_teams WHERE id = $1 AND deleted_at IS NULL`,
      [teamId],
    );
    if (team.rowCount === 0) {
      return { error: 'team_not_found' };
    }
    return team.rows[0];
  }

  /** Real reader for gamification.hackathon_team_fault_coverage (0063) — feeds the
   *  CoverageGrid gamification UI and the leaderboard's fault_coverage_count.
   *  This service is the sole writer, via onFaultScenarioFired subscribed to
   *  bank-simulator-service's hackathon.fault_scenario.fired event. */
  @Get('teams/:teamId/coverage')
  async teamCoverage(@Param('teamId') teamId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT institution, error_behavior AS behavior, attempted, passed
       FROM gamification.hackathon_team_fault_coverage
       WHERE team_id = $1 AND deleted_at IS NULL`,
      [teamId],
    );
    return { team_id: teamId, cells: rows, passed_count: rows.filter((r) => r.passed).length };
  }

  @Get('teams/:teamId/members')
  async listMembers(@Param('teamId') teamId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT user_id, role, joined_at FROM hackathon_team_members WHERE team_id = $1 AND deleted_at IS NULL ORDER BY joined_at`,
      [teamId],
    );
    return { team_id: teamId, members: rows };
  }

  /** Used by hackathon-judging-service's conflict-of-interest check. */
  @Get('teams/:teamId/members/:userId')
  async isMember(@Param('teamId') teamId: string, @Param('userId') userId: string) {
    const pool = getPool();
    const { rowCount } = await pool.query(
      `SELECT 1 FROM hackathon_team_members WHERE team_id = $1 AND user_id = $2 AND deleted_at IS NULL`,
      [teamId, userId],
    );
    return { team_id: teamId, user_id: userId, is_member: (rowCount || 0) > 0 };
  }

  @Patch('teams/:teamId/captain')
  async transferCaptain(
    @Param('teamId') teamId: string,
    @Body() body: { new_captain_user_id: string; current_captain_user_id: string },
  ) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT 1 FROM hackathon_team_members WHERE team_id = $1 AND user_id = $2 AND role = 'captain' AND deleted_at IS NULL`,
      [teamId, body.current_captain_user_id],
    );
    if (current.rowCount === 0) {
      return { error: 'not_captain' };
    }
    await pool.query(
      `UPDATE hackathon_team_members SET role = 'member' WHERE team_id = $1 AND user_id = $2`,
      [teamId, body.current_captain_user_id],
    );
    await pool.query(
      `INSERT INTO hackathon_team_members (team_id, user_id, org_id, role) VALUES ($1, $2, (SELECT org_id FROM hackathon_teams WHERE id = $1), 'captain')
       ON CONFLICT (team_id, user_id) DO UPDATE SET role = 'captain'`,
      [teamId, body.new_captain_user_id],
    );
    return { team_id: teamId, new_captain: body.new_captain_user_id };
  }

  @Post('teams/:teamId/join-requests')
  async requestToJoinTeam(
    @Param('teamId') teamId: string,
    @Body() body: { user_id: string; message?: string },
  ) {
    const pool = getPool();
    const team = await pool.query(
      `SELECT org_id FROM hackathon_teams WHERE id = $1 AND deleted_at IS NULL`,
      [teamId],
    );
    if (team.rowCount === 0) {
      return { error: 'team_not_found' };
    }
    const id = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_team_join_requests (id, org_id, team_id, user_id, status, message)
       VALUES ($1, $2, $3, $4, 'PENDING', $5)`,
      [id, team.rows[0].org_id, teamId, body.user_id, body.message || null],
    );
    return { id, team_id: teamId, user_id: body.user_id, status: 'PENDING' };
  }

  @Get('teams/:teamId/join-requests')
  async listJoinRequests(@Param('teamId') teamId: string, @Query('status') status?: string) {
    const pool = getPool();
    const { rows } = status
      ? await pool.query(
          `SELECT id, user_id, status, message, created_at FROM hackathon_team_join_requests
           WHERE team_id = $1 AND status = $2 AND deleted_at IS NULL ORDER BY created_at`,
          [teamId, status],
        )
      : await pool.query(
          `SELECT id, user_id, status, message, created_at FROM hackathon_team_join_requests
           WHERE team_id = $1 AND deleted_at IS NULL ORDER BY created_at`,
          [teamId],
        );
    return { team_id: teamId, join_requests: rows };
  }

  @Post('join-requests/:id/decide')
  async decideJoinRequest(
    @Param('id') id: string,
    @Body() body: { decision: string; decided_by_user_id?: string },
  ) {
    if (!JOIN_REQUEST_DECISIONS.includes(body.decision)) {
      return { error: 'invalid_decision', valid: JOIN_REQUEST_DECISIONS };
    }
    const pool = getPool();
    const request = await pool.query(
      `SELECT org_id, team_id, user_id, status FROM hackathon_team_join_requests WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (request.rowCount === 0) {
      return { error: 'join_request_not_found' };
    }
    if (request.rows[0].status !== 'PENDING') {
      return { error: 'join_request_already_decided', status: request.rows[0].status };
    }
    await pool.query(
      `UPDATE hackathon_team_join_requests SET status = $1, decided_by_user_id = $2, decided_at = now() WHERE id = $3`,
      [body.decision, body.decided_by_user_id || null, id],
    );
    if (body.decision === 'ACCEPTED') {
      await pool.query(
        `INSERT INTO hackathon_team_members (team_id, user_id, org_id) VALUES ($1, $2, $3)
         ON CONFLICT (team_id, user_id) DO NOTHING`,
        [request.rows[0].team_id, request.rows[0].user_id, request.rows[0].org_id],
      );
    }
    return { id, status: body.decision };
  }

  @Post('events/:id/mentors')
  async assignMentor(
    @Param('id') id: string,
    @Body() body: { user_id: string; expertise_tags?: string[] },
    @Headers('x-user-id') assignerUserId?: string,
  ) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    if (assignerUserId && !(await isOrgMember(event.org_id, assignerUserId))) {
      return { error: 'assigner_not_org_member', org_id: event.org_id };
    }
    const pool = getPool();
    const mentorId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_mentors (id, org_id, event_id, user_id, assigned_by_user_id, expertise_tags)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (event_id, user_id) DO NOTHING`,
      [mentorId, event.org_id, id, body.user_id, assignerUserId || null, JSON.stringify(body.expertise_tags || [])],
    );
    return { event_id: id, user_id: body.user_id };
  }

  @Get('events/:id/mentors')
  async listMentors(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, user_id, expertise_tags, created_at FROM hackathon_mentors
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY created_at`,
      [id],
    );
    return { event_id: id, mentors: rows };
  }

  /** Real reader for gamification.hackathon_badges (0056/awarded by
   *  onFaultScenarioFired — see 0063). */
  @Get('teams/:teamId/badges')
  async teamBadges(@Param('teamId') teamId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT badge_type, awarded_at, metadata FROM gamification.hackathon_badges WHERE team_id = $1 ORDER BY awarded_at`,
      [teamId],
    );
    return { team_id: teamId, badges: rows };
  }

  /** Real backend for the venue's "Mentor Queue" interactive object — a prior
   *  version called a nonexistent /api/v1/hackathon/mentor_queue path with no
   *  service behind it at all. */
  @Post('events/:id/mentor-queue')
  async joinMentorQueue(
    @Param('id') id: string,
    @Body() body: { topic?: string },
    @Headers('x-user-id') userId?: string,
  ) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    if (!userId) {
      return { error: 'user_id_required' };
    }
    const pool = getPool();
    const entryId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_mentor_queue_entries (id, org_id, event_id, user_id, topic, status)
       VALUES ($1, $2, $3, $4, $5, 'QUEUED')`,
      [entryId, event.org_id, id, userId, body.topic || null],
    );
    await pool.query(
      `INSERT INTO hackathon_mentor_queue_status_log (status_log_id, org_id, entry_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'QUEUED', 'joined', $4)`,
      [randomUUID(), event.org_id, entryId, userId],
    );
    const position = await pool.query(
      `SELECT count(*)::int AS n FROM hackathon_mentor_queue_entries
       WHERE event_id = $1 AND status = 'QUEUED' AND deleted_at IS NULL AND created_at <= (
         SELECT created_at FROM hackathon_mentor_queue_entries WHERE id = $2
       )`,
      [id, entryId],
    );
    return { id: entryId, event_id: id, status: 'QUEUED', queue_position: position.rows[0].n };
  }

  @Get('events/:id/mentor-queue')
  async listMentorQueue(@Param('id') id: string, @Query('status') status?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, user_id, topic, status, claimed_by_mentor_user_id, created_at, resolved_at
       FROM hackathon_mentor_queue_entries
       WHERE event_id = $1 AND deleted_at IS NULL ${status ? 'AND status = $2' : ''}
       ORDER BY created_at`,
      status ? [id, status] : [id],
    );
    return { event_id: id, entries: rows };
  }

  @Post('mentor-queue/:entryId/claim')
  async claimMentorQueueEntry(@Param('entryId') entryId: string, @Headers('x-user-id') mentorUserId?: string) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM hackathon_mentor_queue_entries WHERE id = $1 AND deleted_at IS NULL`,
      [entryId],
    );
    if (current.rowCount === 0) {
      return { error: 'entry_not_found' };
    }
    if (current.rows[0].status !== 'QUEUED') {
      return { error: 'invalid_state', expected: 'QUEUED', current: current.rows[0].status };
    }
    await pool.query(
      `INSERT INTO hackathon_mentor_queue_status_log (status_log_id, org_id, entry_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'QUEUED', 'IN_PROGRESS', 'claimed', $4)`,
      [randomUUID(), current.rows[0].org_id, entryId, mentorUserId || null],
    );
    await pool.query(
      `UPDATE hackathon_mentor_queue_entries SET status = 'IN_PROGRESS', claimed_by_mentor_user_id = $1 WHERE id = $2`,
      [mentorUserId || null, entryId],
    );
    return { id: entryId, status: 'IN_PROGRESS', claimed_by_mentor_user_id: mentorUserId || null };
  }

  @Post('mentor-queue/:entryId/resolve')
  async resolveMentorQueueEntry(@Param('entryId') entryId: string) {
    const pool = getPool();
    const current = await pool.query(
      `SELECT org_id, status FROM hackathon_mentor_queue_entries WHERE id = $1 AND deleted_at IS NULL`,
      [entryId],
    );
    if (current.rowCount === 0) {
      return { error: 'entry_not_found' };
    }
    if (current.rows[0].status !== 'IN_PROGRESS') {
      return { error: 'invalid_state', expected: 'IN_PROGRESS', current: current.rows[0].status };
    }
    await pool.query(
      `INSERT INTO hackathon_mentor_queue_status_log (status_log_id, org_id, entry_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'IN_PROGRESS', 'DONE', 'resolved')`,
      [randomUUID(), current.rows[0].org_id, entryId],
    );
    await pool.query(`UPDATE hackathon_mentor_queue_entries SET status = 'DONE', resolved_at = now() WHERE id = $1`, [entryId]);
    return { id: entryId, status: 'DONE' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  subscribeEvents('hackathon.fault_scenario.fired', onFaultScenarioFired);
  await app.listen(3018, '0.0.0.0');
  console.log('hackathon-team-service listening on 3018');
}
bootstrap();
