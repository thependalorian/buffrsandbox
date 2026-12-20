import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, ForbiddenException, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { serviceFetch } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

const SERVICE_NAME = 'virtual-asset-compliance-service';
const UPSTREAM_LEDGER = process.env.UPSTREAM_LEDGER || 'http://127.0.0.1:3030';

type Headers_ = Record<string, string | undefined>;

const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;

function requireAuthority(headers: Headers_): void {
  if (headers['x-auth-trust-mode'] === 'service') return;
  const roles = ['REGULATOR', 'PLATFORM_ADMIN'];
  if (!headers['x-user-id'] || !roles.includes(String(headers['x-member-role'] || ''))) {
    throw new ForbiddenException('virtual_asset_authority_action_requires_a_regulator_or_platform_admin');
  }
}

async function audit(org: string, eventType: string, resourceType: string, resourceId: string, payload: Record<string, unknown>): Promise<void> {
  await recordAuditEvent({ orgId: org, eventType, resourceType, resourceId, payload });
}

async function oneOf(table: string, org: string, id: string): Promise<Record<string, any> | null> {
  const { rows } = await getPool().query(`SELECT * FROM ${table} WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  return rows[0] || null;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3063, note: 'Simulation. No connection to real virtual asset service providers or regulators.' };
  }

  @Post('virtual-assets/:entityType/events')
  async submitEvent(
    @Param('entityType') entityType: string,
    @Body() body: { eventType?: string; data?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Headers_ = {},
  ) {
    const org = orgOf(orgId);
    const types = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'virtual_asset_entity_type' AND active = true`)).rows.map((r) => r.code as string);
    if (!types.includes(entityType.toUpperCase())) return { error: 'invalid_entity_type', valid: types };
    if (!body?.eventType) return { error: 'event_type_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO virtual_asset_events (id, org_id, entity_type_code, event_type_code, payload) VALUES ($1,$2,$3,$4,$5)`,
      [id, org, entityType.toUpperCase(), body.eventType, body.data || {}],
    );
    await getPool().query(
      `INSERT INTO virtual_asset_event_status_log (status_log_id, org_id, virtual_asset_event_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACCEPTED',$4,$5)`,
      [randomUUID(), org, id, 'submitted', userId || null],
    );
    await audit(org, 'VIRTUAL_ASSET_EVENT_SUBMITTED', 'virtual_asset_event', id, { entity_type: entityType, event_type: body.eventType });
    return { id, status: 'ACCEPTED', entity_type: entityType.toUpperCase(), event_type: body.eventType };
  }

  @Post('virtual-assets/:entityType/batch/events')
  async batchEvents(
    @Param('entityType') entityType: string,
    @Body() body: { events?: Array<{ eventType: string; data?: Record<string, unknown> }>; batchId?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    const types = (await getPool().query(`SELECT code FROM type_definition WHERE domain = 'virtual_asset_entity_type' AND active = true`)).rows.map((r) => r.code as string);
    if (!types.includes(entityType.toUpperCase())) return { error: 'invalid_entity_type', valid: types };
    if (!Array.isArray(body?.events) || body.events.length === 0) return { error: 'events_required' };
    const accepted: string[] = [];
    for (const e of body.events) {
      const id = randomUUID();
      await getPool().query(
        `INSERT INTO virtual_asset_events (id, org_id, entity_type_code, event_type_code, payload) VALUES ($1,$2,$3,$4,$5)`,
        [id, org, entityType.toUpperCase(), e.eventType, e.data || {}],
      );
      await getPool().query(
        `INSERT INTO virtual_asset_event_status_log (status_log_id, org_id, virtual_asset_event_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACCEPTED',$4,$5)`,
        [randomUUID(), org, id, 'batch_submitted', userId || null],
      );
      accepted.push(id);
    }
    await audit(org, 'VIRTUAL_ASSET_EVENT_BATCH_SUBMITTED', 'virtual_asset_event', randomUUID(), { entity_type: entityType, count: accepted.length, batch_id: body.batchId || null });
    return { accepted, count: accepted.length, batch_id: body.batchId || null };
  }

  @Get('virtual-assets/:entityType/events')
  async listEvents(@Param('entityType') entityType: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const { rows } = await getPool().query(
      `SELECT id, entity_type_code, event_type_code, payload, created_at FROM virtual_asset_events WHERE org_id = $1 AND entity_type_code = $2 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [org, entityType.toUpperCase()],
    );
    return { events: rows };
  }

  @Get('virtual-assets/events/:id')
  async getEvent(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const e = await oneOf('virtual_asset_events', org, id);
    if (!e) return { error: 'event_not_found' };
    return e;
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: 3063, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
