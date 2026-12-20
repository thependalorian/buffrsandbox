import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall } from '@buffrsandbox/auth';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

const SERVICE_NAME = 'commerce-service';
const PORT = 3068;
const SIMULATION_NOTE = 'Sandbox simulation. Not a real merchant or commerce platform.';
const REGISTRY_ORG = PLATFORM_OPERATOR_ORG_ID;
const CALLER_ROLES = ['INNOVATOR_USER', 'FINTECH_USER', 'BANK_OPS', 'REGULATOR', 'PLATFORM_ADMIN', 'CUSTODIAN_OFFICER'];
const SIM_ROLES = new Set(CALLER_ROLES);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONEY = /^\d+(\.\d{1,2})?$/;

type H = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const sim = <T extends object>(body: T) => ({ ...body, simulation: true, simulation_note: SIMULATION_NOTE });
const fail = (status: number, error: string, extra: object = {}) => new HttpException({ error, ...extra }, status);
function allow(headers: H): boolean {
  if (isServiceCall(headers)) return true;
  const role = first(headers['x-member-role']);
  if (role && SIM_ROLES.has(role)) return true;
  return false;
}

@Controller()
class AppController {
  @Get('health')
  health() { return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'synthetic_commerce' }); }

  // --- merchants ---
  @Get('merchants')
  async listMerchants(@Headers() headers: H, @Query('merchant_type_code') type?: string) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(
      `SELECT id, merchant_ref, name, merchant_type_code, contact_email, region_code, status, created_at FROM merchants WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR merchant_type_code=$2) ORDER BY name LIMIT 500`,
      [REGISTRY_ORG, type || null],
    );
    return sim({ merchants: rows, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('merchants')
  async createMerchant(@Body() body: { merchant_ref?: string; name?: string; merchant_type_code?: string; contact_email?: string; region_code?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const ref = (body?.merchant_ref || '').trim();
    const name = (body?.name || '').trim();
    if (!ref) throw fail(400, 'merchant_ref_required');
    if (!name) throw fail(400, 'name_required');
    const type = (body?.merchant_type_code || 'RETAIL').trim().toUpperCase();
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO merchants (id, org_id, merchant_ref, name, merchant_type_code, contact_email, region_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8)`,
      [id, REGISTRY_ORG, ref, name, type, body?.contact_email || null, body?.region_code || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO merchant_status_log (status_log_id, org_id, merchant_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, merchant_ref: ref, name, merchant_type_code: type, status: 'ACTIVE', sandbox_format_note: SIMULATION_NOTE });
  }

  // --- orders ---
  @Get('orders')
  async listOrders(@Headers() headers: H, @Query('status') status?: string) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(
      `SELECT id, order_ref, merchant_id, customer_ref, total_amount, currency_code, status, created_at FROM merchant_orders WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY created_at DESC LIMIT 500`,
      [REGISTRY_ORG, status || null],
    );
    return sim({ orders: rows, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('orders')
  async createOrder(@Body() body: { order_ref?: string; merchant_id?: string; customer_ref?: string; currency_code?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const ref = (body?.order_ref || '').trim();
    if (!ref) throw fail(400, 'order_ref_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    await getPool().query(
      `INSERT INTO merchant_orders (id, org_id, order_ref, merchant_id, customer_ref, total_amount, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,0,$6,'DRAFT',$7)`,
      [id, REGISTRY_ORG, ref, (body?.merchant_id && UUID.test(body.merchant_id)) ? body.merchant_id : null, body?.customer_ref || null, currency, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO order_status_log (status_log_id, org_id, order_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'DRAFT','created',$4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, order_ref: ref, status: 'DRAFT', currency_code: currency, sandbox_format_note: SIMULATION_NOTE });
  }

  @Get('orders/:id')
  async getOrder(@Param('id') id: string, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const { rows: orows } = await getPool().query(
      `SELECT id, order_ref, merchant_id, customer_ref, total_amount, currency_code, status, created_at FROM merchant_orders WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`,
      [id, REGISTRY_ORG],
    );
    if (orows.length === 0) throw fail(404, 'order_not_found');
    const { rows: items } = await getPool().query(
      `SELECT id, sku, description, quantity, unit_price, currency_code FROM order_items WHERE order_id=$1 AND org_id=$2 AND deleted_at IS NULL`,
      [id, REGISTRY_ORG],
    );
    return sim({ order: orows[0], items, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('orders/:id/items')
  async addItem(@Param('id') id: string, @Body() body: { sku?: string; description?: string; quantity?: number; unit_price?: string; currency_code?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const sku = (body?.sku || '').trim();
    if (!sku) throw fail(400, 'sku_required');
    const qty = Number(body?.quantity ?? 1);
    if (!Number.isFinite(qty) || qty <= 0) throw fail(400, 'invalid_quantity');
    const price = body?.unit_price || '0';
    if (!MONEY.test(price)) throw fail(400, 'invalid_unit_price');
    const currency = (body?.currency_code || 'NAD').trim().toUpperCase();
    const itemId = randomUUID();
    await getPool().query(
      `INSERT INTO order_items (id, org_id, order_id, sku, description, quantity, unit_price, currency_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [itemId, REGISTRY_ORG, id, sku, body?.description || null, qty, price, currency],
    );
    // recompute total
    await getPool().query(
      `UPDATE merchant_orders SET total_amount = (SELECT COALESCE(SUM(quantity * unit_price),0) FROM order_items WHERE order_id=$1 AND deleted_at IS NULL), updated_at = now() WHERE id=$1 AND org_id=$2`,
      [id, REGISTRY_ORG],
    );
    return sim({ id: itemId, order_id: id, sku, quantity: qty, unit_price: price, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('orders/:id/transition')
  async transitionOrder(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (body?.status || '').trim().toUpperCase();
    if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(
      `SELECT status FROM merchant_orders WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`,
      [id, REGISTRY_ORG],
    );
    if (rows.length === 0) throw fail(404, 'order_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'order_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(
      `UPDATE merchant_orders SET status=$1, updated_at=now() WHERE id=$2 AND org_id=$3`,
      [newStatus, id, REGISTRY_ORG],
    );
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO order_status_log (status_log_id, org_id, order_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, body?.reason || null, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }

  // --- fulfilment requests ---
  @Get('fulfilment-requests')
  async listFulfilment(@Headers() headers: H, @Query('status') status?: string) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(
      `SELECT id, request_ref, order_id, merchant_id, status, notes, created_at FROM fulfilment_requests WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY created_at DESC LIMIT 500`,
      [REGISTRY_ORG, status || null],
    );
    return sim({ fulfilment_requests: rows, sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('fulfilment-requests')
  async createFulfilment(@Body() body: { request_ref?: string; order_id?: string; merchant_id?: string; notes?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    const ref = (body?.request_ref || '').trim();
    if (!ref) throw fail(400, 'request_ref_required');
    const id = randomUUID();
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO fulfilment_requests (id, org_id, request_ref, order_id, merchant_id, status, notes, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'REQUESTED',$6,$7)`,
      [id, REGISTRY_ORG, ref, (body?.order_id && UUID.test(body.order_id)) ? body.order_id : null, (body?.merchant_id && UUID.test(body.merchant_id)) ? body.merchant_id : null, body?.notes || null, (user && UUID.test(user)) ? user : null],
    );
    await getPool().query(
      `INSERT INTO fulfilment_request_status_log (status_log_id, org_id, fulfilment_request_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'REQUESTED','created',$4)`,
      [randomUUID(), REGISTRY_ORG, id, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, request_ref: ref, status: 'REQUESTED', sandbox_format_note: SIMULATION_NOTE });
  }

  @Post('fulfilment-requests/:id/transition')
  async transitionFulfilment(@Param('id') id: string, @Body() body: { status?: string; reason?: string }, @Headers() headers: H) {
    if (!allow(headers)) throw fail(403, 'forbidden');
    if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (body?.status || '').trim().toUpperCase();
    if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(
      `SELECT status FROM fulfilment_requests WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`,
      [id, REGISTRY_ORG],
    );
    if (rows.length === 0) throw fail(404, 'fulfilment_request_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'fulfilment_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(
      `UPDATE fulfilment_requests SET status=$1, updated_at=now() WHERE id=$2 AND org_id=$3`,
      [newStatus, id, REGISTRY_ORG],
    );
    const user = first(headers['x-user-id']);
    await getPool().query(
      `INSERT INTO fulfilment_request_status_log (status_log_id, org_id, fulfilment_request_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, body?.reason || null, (user && UUID.test(user)) ? user : null],
    );
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
