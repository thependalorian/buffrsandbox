import { corsOptions, createTenantMiddleware, enforceBootGuard, roleViolation, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Headers, Module, ForbiddenException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'notification-service', port: 3013 };
  }

  @Get('templates')
  async templates() {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT code, label FROM type_definition WHERE domain = 'notification_template' AND active = true ORDER BY sort_order`,
    );
    return { templates: rows };
  }

  @Post('send')
  async send(
    @Body() body: { channel: string; template: string; to: string; subject?: string; payload?: Record<string, unknown> },
    @Headers('x-org-id') orgId?: string,
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    // Sending is a platform operator action, never open to a tenant session.
    const denied = roleViolation(headers, ['PLATFORM_ADMIN']);
    if (denied) throw new ForbiddenException(denied);
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;

    const validTemplate = await pool.query(
      `SELECT 1 FROM type_definition WHERE domain = 'notification_template' AND code = $1 AND active = true`,
      [body.template],
    );
    if (validTemplate.rowCount === 0) {
      return { error: 'invalid_template', code: body.template };
    }
    const validChannel = await pool.query(
      `SELECT 1 FROM type_definition WHERE domain = 'notification_channel' AND code = $1 AND active = true`,
      [body.channel],
    );
    if (validChannel.rowCount === 0) {
      return { error: 'invalid_channel', code: body.channel };
    }

    const id = randomUUID();
    // No email/SMS/webhook provider is configured in this sandbox — status stays
    // QUEUED, honestly, rather than faking a SENT state with nothing behind it.
    await pool.query(
      `INSERT INTO notifications (id, org_id, channel, template_code, to_address, subject, payload, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'QUEUED')`,
      [id, org, body.channel, body.template, body.to, body.subject || null, JSON.stringify(body.payload || {})],
    );
    await pool.query(
      `INSERT INTO notification_status_log (status_log_id, org_id, notification_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'QUEUED', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'QUEUED', channel: body.channel, template: body.template, to: body.to };
  }

  @Get('notifications')
  async list(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await pool.query(
      `SELECT id, channel, template_code, to_address, subject, status, sent_at, created_at
       FROM notifications WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100`,
      [org],
    );
    return { notifications: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('notification-service');

async function bootstrap() {
  enforceBootGuard('notification-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'notification-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  await app.listen(Number(process.env.PORT) || 3013, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3013 });
}
bootstrap();
