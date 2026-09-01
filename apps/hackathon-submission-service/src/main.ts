import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  Module,
  Injectable,
} from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { randomUUID } from 'node:crypto';
import { getPool } from '@buffrsandbox/db';

/**
 * Owns: hackathon_submissions, hackathon_submission_comments. One of 4 services split
 * out of the original hackathon-service (see docs/service-boundaries.md).
 * hackathon-judging-service reads this service's submissions over HTTP for scorecards
 * and outcomes (it needs org_id/team_id, which live here now).
 */
const UPSTREAM_EVENTS = process.env.UPSTREAM_HACKATHON_EVENTS || 'http://127.0.0.1:3011';

/**
 * Real-time chat for submission comments (docs/prd.md gap #4's "still not covered"
 * item, docs/hackathon-service-design.md §5). No new deployed infrastructure — Socket.IO
 * runs in this same NestJS process on the same port, unlike a separate message-broker
 * or chat-service deployment. Clients join a room named after the submission id
 * (`client.emit('join', submissionId)`) and receive a `comment` event whenever
 * `POST /submissions/:id/comments` writes a new row, in addition to the existing
 * `GET /submissions/:id/comments` REST history endpoint.
 */
@Injectable()
@WebSocketGateway({ cors: { origin: '*' } })
class CommentsGateway {
  @WebSocketServer() server!: Server;

  @SubscribeMessage('join')
  handleJoin(@MessageBody() submissionId: string, @ConnectedSocket() client: Socket) {
    client.join(submissionId);
  }

  emitComment(submissionId: string, comment: Record<string, unknown>) {
    this.server?.to(submissionId).emit('comment', comment);
  }
}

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

@Controller()
class AppController {
  constructor(private readonly comments: CommentsGateway) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'hackathon-submission-service', port: 3019 };
  }

  @Put('events/:id/teams/:teamId/submission')
  async upsertSubmission(
    @Param('id') id: string,
    @Param('teamId') teamId: string,
    @Body()
    body: {
      title: string;
      payload?: Record<string, unknown>;
      status?: string;
    },
  ) {
    const event = await fetchEvent(id);
    if (!event) {
      return { error: 'event_not_found' };
    }
    const pool = getPool();
    const existing = await pool.query(
      `SELECT id, status FROM hackathon_submissions WHERE event_id = $1 AND team_id = $2 AND deleted_at IS NULL`,
      [id, teamId],
    );
    if (existing.rowCount && existing.rowCount > 0) {
      const submissionId = existing.rows[0].id;
      const newStatus = body.status || existing.rows[0].status;
      await pool.query(
        `UPDATE hackathon_submissions SET title = $1, payload = $2, status = $3, updated_at = now() WHERE id = $4`,
        [body.title, JSON.stringify(body.payload || {}), newStatus, submissionId],
      );
      return { id: submissionId, event_id: id, team_id: teamId, status: newStatus, updated: true };
    }
    const submissionId = randomUUID();
    await pool.query(
      `INSERT INTO hackathon_submissions (id, org_id, event_id, team_id, title, status, payload, submitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now())`,
      [
        submissionId,
        event.org_id,
        id,
        teamId,
        body.title,
        body.status || 'DRAFT',
        JSON.stringify(body.payload || {}),
      ],
    );
    return { id: submissionId, event_id: id, team_id: teamId, status: body.status || 'DRAFT', updated: false };
  }

  @Get('events/:id/submissions')
  async listSubmissions(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, team_id, title, status, submitted_at FROM hackathon_submissions
       WHERE event_id = $1 AND deleted_at IS NULL ORDER BY submitted_at`,
      [id],
    );
    return { event_id: id, submissions: rows };
  }

  /**
   * Cross-team visibility ("diversity of thinking"/inspiration sharing —
   * docs/prd.md gap #4, docs/open-questions.md F45). Deliberately narrower than the
   * full submission record: title + description only, no demo_url/repository_url/full
   * payload and no scores — enough for other teams to see what's being built without
   * exposing a team's actual working links or judging state to competitors, and
   * without any additional visibility-policy decision (per-event opt-out, etc.) that
   * would need product input. Only SUBMITTED-or-later entries show — DRAFT stays
   * private to the owning team.
   */
  @Get('events/:id/submissions/public')
  async listPublicSubmissions(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, team_id, title, payload->>'description' AS description, status, submitted_at
       FROM hackathon_submissions
       WHERE event_id = $1 AND status != 'DRAFT' AND deleted_at IS NULL
       ORDER BY submitted_at`,
      [id],
    );
    return { event_id: id, submissions: rows };
  }

  /** Used by hackathon-judging-service (scorecards/outcomes need org_id + team_id). */
  @Get('submissions/:id')
  async submissionDetail(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, org_id, event_id, team_id, title, status, payload, submitted_at, screening_results
       FROM hackathon_submissions WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (rows.length === 0) {
      return { error: 'submission_not_found' };
    }
    return rows[0];
  }

  @Post('submissions/:id/validate')
  async validateSubmission(@Param('id') id: string) {
    const pool = getPool();
    const submission = await pool.query(
      `SELECT payload, screening_results FROM hackathon_submissions WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (submission.rowCount === 0) {
      return { error: 'submission_not_found' };
    }
    const payload = submission.rows[0].payload || {};
    const screeningResults = submission.rows[0].screening_results || {};
    const checks = screeningResults.checks || [];
    const passed = checks.every((c: Record<string, unknown>) => c.passed !== false);
    return { id, passed, checks };
  }

  @Post('submissions/:id/screen')
  async screenSubmission(@Param('id') id: string) {
    const pool = getPool();
    const submission = await pool.query(
      `SELECT payload FROM hackathon_submissions WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (submission.rowCount === 0) {
      return { error: 'submission_not_found' };
    }
    const payload = submission.rows[0].payload || {};
    const reasons: string[] = [];
    if (!payload.demo_url) reasons.push('missing demo_url');
    if (!payload.repository_url) reasons.push('missing repository_url');
    if (!payload.description || String(payload.description).length < 50) reasons.push('description under 50 characters');

    const passed = reasons.length === 0;
    const newStatus = passed ? 'TECHNICAL_REVIEW' : 'SCREENING';
    const screeningResults = {
      passed,
      checks: [
        { name: 'repo_accessible', passed: !!payload.repository_url, message: payload.repository_url ? 'OK' : 'missing repository_url' },
        { name: 'demo_video_present', passed: !!payload.demo_url, message: payload.demo_url ? 'OK' : 'missing demo_url' },
        { name: 'description_minimum', passed: !!(payload.description && String(payload.description).length >= 50), message: payload.description && String(payload.description).length >= 50 ? 'OK' : 'description under 50 characters' },
      ],
    };
    await pool.query(
      `UPDATE hackathon_submissions SET status = $1, screening_results = $2 WHERE id = $3`,
      [newStatus, JSON.stringify(screeningResults), id],
    );
    return { id, passed, status: newStatus, reasons, screening_results: screeningResults };
  }

  /** Called by hackathon-judging-service after an outcome is recorded. */
  @Post('submissions/:id/status')
  async setStatus(@Param('id') id: string, @Body() body: { status: string }) {
    const pool = getPool();
    const { rowCount } = await pool.query(
      `UPDATE hackathon_submissions SET status = $1 WHERE id = $2 AND deleted_at IS NULL`,
      [body.status, id],
    );
    if (rowCount === 0) {
      return { error: 'submission_not_found' };
    }
    return { id, status: body.status };
  }

  @Post('submissions/:id/comments')
  async addComment(@Param('id') id: string, @Body() body: { author_user_id: string; body: string }) {
    const pool = getPool();
    const submission = await pool.query(
      `SELECT org_id FROM hackathon_submissions WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (submission.rowCount === 0) {
      return { error: 'submission_not_found' };
    }
    const commentId = randomUUID();
    const createdAt = new Date().toISOString();
    await pool.query(
      `INSERT INTO hackathon_submission_comments (id, org_id, submission_id, author_user_id, body, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [commentId, submission.rows[0].org_id, id, body.author_user_id, body.body, createdAt],
    );
    this.comments.emitComment(id, {
      id: commentId,
      submission_id: id,
      author_user_id: body.author_user_id,
      body: body.body,
      created_at: createdAt,
    });
    return { id: commentId, submission_id: id, author_user_id: body.author_user_id };
  }

  @Get('submissions/:id/comments')
  async listComments(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, author_user_id, body, created_at FROM hackathon_submission_comments
       WHERE submission_id = $1 AND deleted_at IS NULL ORDER BY created_at`,
      [id],
    );
    return { submission_id: id, comments: rows };
  }
}

@Module({ controllers: [AppController], providers: [CommentsGateway] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3019, '0.0.0.0');
  console.log('hackathon-submission-service listening on 3019');
}
bootstrap();
