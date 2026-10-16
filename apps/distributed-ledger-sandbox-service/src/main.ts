import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

const SERVICE_NAME = 'distributed-ledger-sandbox-service';
const PORT = Number(process.env.PORT) || 3016;
const GENESIS_PREVIOUS = '0'.repeat(64);

const VALID_TRANSITIONS: Record<string, string[]> = {
  PROVISIONING: ['READY'],
  READY: ['STOPPED'],
  STOPPED: [],
};

function hashBlock(previousHash: string, blockNumber: number, payload: unknown): string {
  return createHash('sha256')
    .update(`${previousHash}:${blockNumber}:${JSON.stringify(payload)}`)
    .digest('hex');
}

async function appendGenesisBlock(orgId: string, sessionId: string) {
  const pool = getPool();
  const genesisPayload = { type: 'GENESIS', network: 'besu-dev-stand-in' };
  const blockHash = hashBlock(GENESIS_PREVIOUS, 0, genesisPayload);
  await pool.query(
    `INSERT INTO dlt_blocks (id, org_id, session_id, block_number, previous_hash, block_hash, payload)
     VALUES ($1, $2, $3, 0, $4, $5, $6)`,
    [randomUUID(), orgId, sessionId, GENESIS_PREVIOUS, blockHash, JSON.stringify(genesisPayload)],
  );
  return blockHash;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      runtime: 'postgres-chain-stand-in',
      note: 'Sandbox Besu-stand-in append-only chain — not a live mainnet node',
    };
  }

  @Post('sessions')
  async create(@Body() body: { network_profile?: string }, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const networkProfile = body.network_profile || 'besu-dev';
    await pool.query(
      `INSERT INTO dlt_sandbox_sessions (id, org_id, status, network_profile)
       VALUES ($1, $2, 'PROVISIONING', $3)`,
      [id, org, networkProfile],
    );
    await pool.query(
      `INSERT INTO dlt_sandbox_session_status_log (status_log_id, org_id, session_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PROVISIONING', 'created')`,
      [randomUUID(), org, id],
    );
    await appendGenesisBlock(org, id);
    const endpointUrl = `/dlt/sessions/${id}/chain`;
    await pool.query(
      `INSERT INTO dlt_sandbox_session_status_log (status_log_id, org_id, session_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'PROVISIONING', 'READY', 'genesis_provisioned')`,
      [randomUUID(), org, id],
    );
    await pool.query(
      `UPDATE dlt_sandbox_sessions
       SET status = 'READY', endpoint_url = $1, updated_at = now()
       WHERE id = $2 AND org_id = $3`,
      [endpointUrl, id, org],
    );
    return {
      id,
      org_id: org,
      status: 'READY',
      network_profile: networkProfile,
      endpoint_url: endpointUrl,
      runtime: 'postgres-chain-stand-in',
    };
  }

  @Get('sessions')
  async list(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, status, network_profile, endpoint_url, created_at
       FROM dlt_sandbox_sessions
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { sessions: rows };
  }

  @Get('sessions/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(`SELECT * FROM dlt_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, (orgId || PLATFORM_OPERATOR_ORG_ID)]);
    if (rows.length === 0) {
      return { error: 'session_not_found' };
    }
    const blockCount = await pool.query(
      `SELECT count(*)::int AS n FROM dlt_blocks WHERE session_id = $1 AND org_id = $2`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    return { ...rows[0], block_count: blockCount.rows[0]?.n ?? 0 };
  }

  @Get('sessions/:id/chain')
  async chain(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const session = await pool.query(
      `SELECT id FROM dlt_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    if (session.rowCount === 0) return { error: 'session_not_found' };
    const { rows } = await pool.query(
      `SELECT block_number, previous_hash, block_hash, payload, created_at
       FROM dlt_blocks
       WHERE session_id = $1 AND org_id = $2
       ORDER BY block_number ASC`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    return { session_id: id, blocks: rows };
  }

  @Post('sessions/:id/blocks')
  async appendBlock(
    @Param('id') id: string,
    @Body() body: { payload?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const session = await pool.query(
      `SELECT status FROM dlt_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (session.rowCount === 0) return { error: 'session_not_found' };
    if (session.rows[0].status !== 'READY') {
      return { error: 'session_not_ready', status: session.rows[0].status };
    }
    const latest = await pool.query(
      `SELECT block_number, block_hash FROM dlt_blocks
       WHERE org_id = $1 AND session_id = $2
       ORDER BY block_number DESC LIMIT 1`,
      [org, id],
    );
    if (latest.rowCount === 0) return { error: 'genesis_missing' };
    const prev = latest.rows[0];
    const blockNumber = Number(prev.block_number) + 1;
    const payload = body.payload || { type: 'TX', data: {} };
    const blockHash = hashBlock(String(prev.block_hash), blockNumber, payload);
    const blockId = randomUUID();
    await pool.query(
      `INSERT INTO dlt_blocks (id, org_id, session_id, block_number, previous_hash, block_hash, payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [blockId, org, id, blockNumber, prev.block_hash, blockHash, JSON.stringify(payload)],
    );
    return { id: blockId, session_id: id, block_number: blockNumber, block_hash: blockHash, payload };
  }

  @Post('sessions/:id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }, @Headers('x-org-id') callerOrg?: string) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM dlt_sandbox_sessions WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, callerOrg || PLATFORM_OPERATOR_ORG_ID]);
    if (current.rowCount === 0) {
      return { error: 'session_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = VALID_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO dlt_sandbox_session_status_log (status_log_id, org_id, session_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    await pool.query(`UPDATE dlt_sandbox_sessions SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [body.status, id, orgId]);
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('distributed-ledger-sandbox-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'distributed-ledger-sandbox-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  console.log(`${SERVICE_NAME} listening on ${PORT}`);
}
bootstrap();
