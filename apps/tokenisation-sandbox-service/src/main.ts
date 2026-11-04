import { corsOptions, enforceBootGuard, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';

const SERVICE_NAME = 'tokenisation-sandbox-service';
const PORT = Number(process.env.PORT) || 3039;

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      runtime: 'sandbox-mint-ledger',
      note: 'Tokenisation sandbox — not a live securities registry',
    };
  }

  @Post('assets')
  async createAsset(
    @Body() body: { asset_code: string; display_name: string; currency_code?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    if (!body.asset_code || !body.display_name) {
      return { error: 'asset_code_and_display_name_required' };
    }
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO tokenisation_assets (id, org_id, asset_code, display_name, currency_code, status)
       VALUES ($1, $2, $3, $4, $5, 'DRAFT')`,
      [id, org, body.asset_code.toUpperCase(), body.display_name, body.currency_code || 'NAD'],
    );
    await getPool().query(
      `INSERT INTO tokenisation_asset_status_log (status_log_id, org_id, asset_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'DRAFT', 'created')`,
      [randomUUID(), org, id],
    );
    return { id, asset_code: body.asset_code.toUpperCase(), status: 'DRAFT' };
  }

  @Get('assets')
  async listAssets(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, asset_code, display_name, total_supply, currency_code, status, created_at
       FROM tokenisation_assets
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { assets: rows };
  }

  @Post('assets/:id/activate')
  async activateAsset(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await pool.query(
      `SELECT status FROM tokenisation_assets WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'asset_not_found' };
    if (current.rows[0].status !== 'DRAFT') {
      return { error: 'invalid_transition', status: current.rows[0].status };
    }
    await pool.query(
      `UPDATE tokenisation_assets SET status = 'ACTIVE', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await pool.query(
      `INSERT INTO tokenisation_asset_status_log (status_log_id, org_id, asset_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'DRAFT', 'ACTIVE', 'activated')`,
      [randomUUID(), org, id],
    );
    return { id, status: 'ACTIVE' };
  }

  @Post('mints')
  async createMint(
    @Body() body: { asset_id: string; quantity: number; recipient_ref: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const quantity = Number(body.quantity);
    if (!body.asset_id || !body.recipient_ref || !Number.isFinite(quantity) || quantity <= 0) {
      return { error: 'invalid_mint_request' };
    }
    const asset = await getPool().query(
      `SELECT id, status FROM tokenisation_assets WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [body.asset_id, org],
    );
    if (asset.rowCount === 0) return { error: 'asset_not_found' };
    if (asset.rows[0].status !== 'ACTIVE') {
      return { error: 'asset_not_active', status: asset.rows[0].status };
    }
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO tokenisation_mint_requests (id, org_id, asset_id, quantity, recipient_ref, status)
       VALUES ($1, $2, $3, $4, $5, 'PENDING')`,
      [id, org, body.asset_id, quantity, body.recipient_ref],
    );
    await getPool().query(
      `INSERT INTO tokenisation_mint_status_log (status_log_id, org_id, mint_request_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, NULL, 'PENDING', 'mint_requested')`,
      [randomUUID(), org, id],
    );
    return { id, asset_id: body.asset_id, status: 'PENDING', quantity };
  }

  @Post('mints/:id/execute')
  async executeMint(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const mint = await pool.query(
      `SELECT asset_id, quantity, status FROM tokenisation_mint_requests
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (mint.rowCount === 0) return { error: 'mint_not_found' };
    if (mint.rows[0].status !== 'PENDING') {
      return { error: 'invalid_transition', status: mint.rows[0].status };
    }
    const { asset_id: assetId, quantity } = mint.rows[0];
    await pool.query(
      `UPDATE tokenisation_assets
       SET total_supply = total_supply + $1, updated_at = now()
       WHERE id = $2 AND org_id = $3`,
      [quantity, assetId, org],
    );
    await pool.query(
      `UPDATE tokenisation_mint_requests SET status = 'MINTED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await pool.query(
      `INSERT INTO tokenisation_mint_status_log (status_log_id, org_id, mint_request_id, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'PENDING', 'MINTED', 'sandbox_mint_executed')`,
      [randomUUID(), org, id],
    );
    const supply = await pool.query(
      `SELECT total_supply FROM tokenisation_assets WHERE id = $1 AND org_id = $2`,
      [assetId, org],
    );
    return {
      id,
      status: 'MINTED',
      asset_id: assetId,
      quantity,
      asset_total_supply: supply.rows[0]?.total_supply,
    };
  }

  @Get('mints')
  async listMints(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT m.id, m.asset_id, a.asset_code, m.quantity, m.recipient_ref, m.status, m.created_at
       FROM tokenisation_mint_requests m
       JOIN tokenisation_assets a ON a.id = m.asset_id
       WHERE m.org_id = $1 AND m.deleted_at IS NULL
       ORDER BY m.created_at DESC
       LIMIT 50`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { mints: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('tokenisation-sandbox-service');

async function bootstrap() {
  enforceBootGuard('tokenisation-sandbox-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'tokenisation-sandbox-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
