import { corsOptions, createTenantMiddleware, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Param, Module } from '@nestjs/common';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'institution-service', port: 3002 };
  }

  @Get()
  async list() {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT code, name, pack_slug, institution_type, status
       FROM institutions
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY name`,
      [PLATFORM_OPERATOR_ORG_ID],
    );
    return { institutions: rows };
  }

  @Get('rails')
  async rails() {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT code, name, category, api_base_path, status
       FROM rail_products
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY category, code`,
      [PLATFORM_OPERATOR_ORG_ID],
    );
    return { rails: rows };
  }

  @Get(':code')
  async detail(@Param('code') code: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT code, name, pack_slug, institution_type, status, metadata
       FROM institutions
       WHERE org_id = $1 AND code = $2 AND deleted_at IS NULL`,
      [PLATFORM_OPERATOR_ORG_ID, code],
    );
    if (rows.length === 0) {
      return { error: 'institution_not_found', code };
    }
    return rows[0];
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('institution-service');

async function bootstrap() {
  enforceBootGuard('institution-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'institution-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  await app.listen(Number(process.env.PORT) || 3002, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3002 });
}
bootstrap();
