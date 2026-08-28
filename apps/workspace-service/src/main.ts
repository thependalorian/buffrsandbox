import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';

const VALID_TRANSITIONS: Record<string, string[]> = {
  PROVISIONING: ['READY'],
  READY: ['SUSPENDED', 'DESTROYED'],
  SUSPENDED: ['READY', 'DESTROYED'],
  DESTROYED: [],
};

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'workspace-service', port: 3010 };
  }

  @Get()
  async list(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await pool.query(
      `SELECT id, listing_id, application_id, status, dataset_bundle, endpoint_url, created_at, updated_at
       FROM workspaces
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 100`,
      [org],
    );
    return { workspaces: rows };
  }

  @Post()
  async provision(
    @Body() body: { listing_id?: string; application_id?: string; dataset_bundle?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const datasetBundle = body.dataset_bundle || 'customers-10k';
    const endpointUrl = `http://workspace-service:3010/${id}`;
    await pool.query(
      `INSERT INTO workspaces (id, org_id, listing_id, application_id, status, dataset_bundle, endpoint_url)
       VALUES ($1, $2, $3, $4, 'PROVISIONING', $5, $6)`,
      [id, org, body.listing_id || null, body.application_id || null, datasetBundle, endpointUrl],
    );
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PROVISIONING', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, org_id: org, status: 'PROVISIONING', listing_id: body.listing_id || null, dataset_bundle: datasetBundle, endpoint_url: endpointUrl };
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const pool = getPool();
    const { rows } = await pool.query(`SELECT * FROM workspaces WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (rows.length === 0) {
      return { error: 'workspace_not_found' };
    }
    return rows[0];
  }

  @Post(':id/transition')
  async transition(@Param('id') id: string, @Body() body: { status: string; reason?: string }) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM workspaces WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'workspace_not_found' };
    }
    const { org_id: orgId, status: fromStatus } = current.rows[0];
    const allowed = VALID_TRANSITIONS[fromStatus] || [];
    if (!allowed.includes(body.status)) {
      return { error: 'invalid_transition', from: fromStatus, to: body.status, allowed };
    }
    await pool.query(
      `INSERT INTO workspace_status_log (status_log_id, org_id, workspace_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), orgId, id, fromStatus, body.status, body.reason || null],
    );
    // Data destroyed, not archived, on termination — clear the endpoint so it can't be reused.
    if (body.status === 'DESTROYED') {
      await pool.query(`UPDATE workspaces SET status = $1, endpoint_url = NULL, updated_at = now() WHERE id = $2`, [
        body.status,
        id,
      ]);
    } else {
      await pool.query(`UPDATE workspaces SET status = $1, updated_at = now() WHERE id = $2`, [body.status, id]);
    }
    return { id, status: body.status };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  await app.listen(3010, '0.0.0.0');
  console.log('workspace-service listening on 3010');
}
bootstrap();
