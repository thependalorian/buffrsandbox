import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool } from '@buffrsandbox/db';

/**
 * Owns: hackathon_judges, hackathon_judging_criteria, hackathon_scorecards,
 * hackathon_submission_outcomes. One of 4 services split out of the original
 * hackathon-service (see docs/service-boundaries.md). The conflict-of-interest guard —
 * previously a single SQL join against hackathon_team_members in the same process — is
 * now an HTTP call to hackathon-team-service; the leaderboard — previously one SQL
 * JOIN across hackathon_submissions/hackathon_teams/hackathon_scorecards — is now a
 * fan-out to hackathon-submission-service and hackathon-team-service merged with a local
 * scorecard aggregate. This is the real latency/complexity cost of the split, done
 * honestly rather than hidden behind a shared-DB read.
 */
const OUTCOME_VALUES = ['WINNER', 'RUNNER_UP', 'NO_AWARD'];
const UPSTREAM_EVENTS = process.env.UPSTREAM_HACKATHON_EVENTS || 'http://127.0.0.1:3011';
const UPSTREAM_TEAMS = process.env.UPSTREAM_HACKATHON_TEAMS || 'http://127.0.0.1:3018';
const UPSTREAM_SUBMISSIONS = process.env.UPSTREAM_HACKATHON_SUBMISSIONS || 'http://127.0.0.1:3019';
const UPSTREAM_IDENTITY = process.env.UPSTREAM_IDENTITY || 'http://127.0.0.1:3001';

async function fetchEvent(id: string): Promise<{ org_id: string } | null> {
  try {
    const r = await fetch(`${UPSTREAM_EVENTS}/events/${id}`);
    if (!r.ok) return null;
    const data = (await r.json()) as { org_id?: string };
    if (!data.org_id) return null;
    return { org_id: data.org_id };
  } catch {
    return null;
  }
}

async function fetchSubmission(id: string): Promise<{ org_id: string; team_id: string; title: string } | null> {
  try {
    const r = await fetch(`${UPSTREAM_SUBMISSIONS}/submissions/${id}`);
    if (!r.ok) return null;
    const data = (await r.json()) as { org_id?: string; team_id?: string; title?: string };
    if (!data.org_id || !data.team_id) return null;
    return { org_id: data.org_id, team_id: data.team_id, title: data.title || '' };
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

async function isTeamMember(teamId: string, userId: string): Promise<boolean> {
  try {
    const r = await fetch(`${UPSTREAM_TEAMS}/teams/${teamId}/members/${userId}`);
    if (!r.ok) return false;
    const data = (await r.json()) as { is_member?: boolean };
    return !!data.is_member;
  } catch {
    return false;
  }
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'hackathon-judging-service', port: 3020 };
  }

  @Post('events/:id/criteria')
  async addCriteria(@Param('id') id: string, @Body() body: { name: string; weight_pct: number; sort_order?: number }) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    const pool = getPool();
    const criteriaId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_judging_criteria (id, org_id, event_id, name, weight_pct, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [criteriaId, event.org_id, id, body.name, body.weight_pct, body.sort_order || 0],
    );
    return { id: criteriaId, event_id: id, name: body.name, weight_pct: body.weight_pct };
  }

  @Get('events/:id/criteria')
  async listCriteria(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, name, weight_pct, sort_order FROM hackathon_judging_criteria
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY sort_order`,
      [id],
    );
    return { event_id: id, criteria: rows };
  }

  @Post('events/:id/judges')
  async assignJudge(@Param('id') id: string, @Body() body: { user_id: string }, @Headers('x-user-id') assignerUserId?: string) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    if (assignerUserId && !(await isOrgMember(event.org_id, assignerUserId))) {
      return { error: 'assigner_not_org_member', org_id: event.org_id };
    }
    const pool = getPool();
    const judgeId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_judges (id, org_id, event_id, user_id, assigned_by_user_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (event_id, user_id) DO NOTHING`,
      [judgeId, event.org_id, id, body.user_id, assignerUserId || null],
    );
    return { event_id: id, user_id: body.user_id };
  }

  @Get('events/:id/judges')
  async listJudges(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, user_id, assigned_by_user_id, created_at FROM hackathon_judges
       WHERE event_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return { event_id: id, judges: rows };
  }

  @Post('submissions/:id/scorecards')
  async addScorecard(
    @Param('id') id: string,
    @Body()
    body: {
      judge_user_id: string;
      criteria_id?: string;
      round?: string;
      scores?: Record<string, unknown>;
      total: number;
      notes?: string;
    },
  ) {
    const submission = await fetchSubmission(id);
    if (!submission) {
      return { error: 'submission_not_found' };
    }
    if (await isTeamMember(submission.team_id, body.judge_user_id)) {
      return { error: 'conflict_of_interest', detail: 'judge is a member of the submitting team' };
    }

    const pool = getPool();
    const scorecardId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_scorecards (id, org_id, submission_id, judge_user_id, round, criteria_id, scores, total, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        scorecardId,
        submission.org_id,
        id,
        body.judge_user_id,
        body.round || 'TECHNICAL',
        body.criteria_id || null,
        JSON.stringify(body.scores || {}),
        body.total,
        body.notes || null,
      ],
    );
    return { id: scorecardId, submission_id: id, judge_user_id: body.judge_user_id, total: body.total };
  }

  @Get('submissions/:id/feedback')
  async submissionFeedback(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT judge_user_id, round, criteria_id, scores, total, notes, created_at
       FROM hackathon_scorecards WHERE submission_id = $1 ORDER BY created_at`,
      [id],
    );
    return { submission_id: id, scorecards: rows };
  }

  @Get('events/:id/leaderboard')
  async leaderboard(@Param('id') id: string) {
    const [submissionsRes, teamsRes] = await Promise.all([
      fetch(`${UPSTREAM_SUBMISSIONS}/events/${id}/submissions`).then((r) => (r.ok ? r.json() : { submissions: [] })),
      fetch(`${UPSTREAM_TEAMS}/events/${id}/teams`).then((r) => (r.ok ? r.json() : { teams: [] })),
    ]);
    const submissions: { id: string; team_id: string; title: string }[] = submissionsRes.submissions || [];
    const teams: { id: string; name: string }[] = teamsRes.teams || [];
    const teamNameById = new Map(teams.map((t) => [t.id, t.name]));

    const pool = getPool();
    const entries = await Promise.all(
      submissions.map(async (s) => {
        const { rows } = await pool.query(
          `SELECT ROUND(AVG(total), 2) AS average_score, count(*)::int AS scorecard_count
           FROM hackathon_scorecards WHERE submission_id = $1`,
          [s.id],
        );
        return {
          submission_id: s.id,
          title: s.title,
          team_name: teamNameById.get(s.team_id) || null,
          average_score: rows[0].average_score,
          scorecard_count: rows[0].scorecard_count,
        };
      }),
    );
    entries.sort((a, b) => (b.average_score || 0) - (a.average_score || 0));
    return { event_id: id, leaderboard: entries };
  }

  @Post('submissions/:id/outcomes')
  async recordOutcome(
    @Param('id') id: string,
    @Body() body: { outcome: string; grants_sandbox_access?: boolean; decided_by_user_id?: string },
  ) {
    if (!OUTCOME_VALUES.includes(body.outcome)) {
      return { error: 'invalid_outcome', valid: OUTCOME_VALUES };
    }
    const submission = await fetchSubmission(id);
    if (!submission) {
      return { error: 'submission_not_found' };
    }
    const pool = getPool();
    const outcomeId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_submission_outcomes (id, org_id, submission_id, outcome, grants_sandbox_access, decided_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (submission_id) DO UPDATE SET
         outcome = EXCLUDED.outcome, grants_sandbox_access = EXCLUDED.grants_sandbox_access,
         decided_by_user_id = EXCLUDED.decided_by_user_id`,
      [outcomeId, submission.org_id, id, body.outcome, body.grants_sandbox_access || false, body.decided_by_user_id || null],
    );
    try {
      await fetch(`${UPSTREAM_SUBMISSIONS}/submissions/${id}/status`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'SCORED' }),
      });
    } catch {
      // Outcome is recorded either way; the submission's status flag is best-effort.
    }
    return { submission_id: id, outcome: body.outcome, grants_sandbox_access: body.grants_sandbox_access || false };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3020, '0.0.0.0');
  console.log('hackathon-judging-service listening on 3020');
}
bootstrap();
