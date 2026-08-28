import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool } from '@buffrsandbox/db';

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

  @Post('events/:id/teams')
  async createTeam(@Param('id') id: string, @Body() body: { name: string; member_user_ids?: string[] }) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    const pool = getPool();
    const teamId = randomUUID();
    await pool.query(`INSERT INTO hackathon_teams (id, org_id, event_id, name) VALUES ($1, $2, $3, $4)`, [
      teamId,
      event.org_id,
      id,
      body.name,
    ]);
    for (const userId of body.member_user_ids || []) {
      await pool.query(
        `INSERT INTO hackathon_team_members (team_id, user_id, org_id) VALUES ($1, $2, $3)
         ON CONFLICT (team_id, user_id) DO NOTHING`,
        [teamId, userId, event.org_id],
      );
    }
    return { id: teamId, event_id: id, name: body.name };
  }

  @Get('teams/:teamId/members')
  async listMembers(@Param('teamId') teamId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT user_id, joined_at FROM hackathon_team_members WHERE team_id = $1 AND deleted_at IS NULL ORDER BY joined_at`,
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

  @Post('teams/:teamId/join-requests')
  async requestToJoinTeam(
    @Param('teamId') teamId: string,
    @Body() body: { user_id: string; message?: string },
  ) {
    const pool = getPool();
    const team = await pool.query(`SELECT org_id FROM hackathon_teams WHERE id = $1 AND deleted_at IS NULL`, [teamId]);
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
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3018, '0.0.0.0');
  console.log('hackathon-team-service listening on 3018');
}
bootstrap();
