import { startService } from '@buffrsandbox/service-kit';
import { Body, Controller, Get, Headers, HttpException, Module, Param, Post, Query } from '@nestjs/common';
import { isServiceCall } from '@buffrsandbox/auth';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

const SERVICE_NAME = 'logistics-service';
const PORT = 3069;
const SIMULATION_NOTE = 'Sandbox simulation. Not a real logistics, carrier or customs platform.';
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
const userOf = (h: H) => { const u = first(h['x-user-id']); return (u && UUID.test(u)) ? u : null; };

@Controller()
class AppController {
  @Get('health') health() { return sim({ status: 'ok', service: SERVICE_NAME, port: PORT, role: 'synthetic_logistics' }); }

  // warehouses
  @Get('warehouses') async listWarehouses(@Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(`SELECT id, warehouse_ref, name, region_code, status, created_at FROM warehouses WHERE org_id=$1 AND deleted_at IS NULL ORDER BY name LIMIT 500`, [REGISTRY_ORG]);
    return sim({ warehouses: rows, sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('warehouses') async createWarehouse(@Body() b: { warehouse_ref?: string; name?: string; region_code?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.warehouse_ref || '').trim(); const name = (b?.name || '').trim();
    if (!ref) throw fail(400, 'warehouse_ref_required'); if (!name) throw fail(400, 'name_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO warehouses (id, org_id, warehouse_ref, name, region_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6)`, [id, REGISTRY_ORG, ref, name, b?.region_code || null, userOf(h)]);
    await getPool().query(`INSERT INTO warehouse_status_log (status_log_id, org_id, warehouse_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ACTIVE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, warehouse_ref: ref, name, status: 'ACTIVE', sandbox_format_note: SIMULATION_NOTE });
  }

  // inventory
  @Get('inventory') async listInventory(@Headers() h: H, @Query('status') status?: string) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(`SELECT id, sku, description, warehouse_id, quantity, reserved_quantity, status, created_at FROM inventory_items WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY sku LIMIT 500`, [REGISTRY_ORG, status || null]);
    return sim({ inventory: rows, sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('inventory') async createInventory(@Body() b: { sku?: string; description?: string; warehouse_id?: string; quantity?: number }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const sku = (b?.sku || '').trim(); if (!sku) throw fail(400, 'sku_required');
    const qty = Number(b?.quantity ?? 0); if (!Number.isFinite(qty) || qty < 0) throw fail(400, 'invalid_quantity');
    const id = randomUUID();
    await getPool().query(`INSERT INTO inventory_items (id, org_id, sku, description, warehouse_id, quantity, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'IN_STOCK',$7)`, [id, REGISTRY_ORG, sku, b?.description || null, (b?.warehouse_id && UUID.test(b.warehouse_id)) ? b.warehouse_id : null, qty, userOf(h)]);
    await getPool().query(`INSERT INTO inventory_status_log (status_log_id, org_id, inventory_item_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'IN_STOCK','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, sku, quantity: qty, status: 'IN_STOCK', sandbox_format_note: SIMULATION_NOTE });
  }

  // shipments
  @Get('shipments') async listShipments(@Headers() h: H, @Query('status') status?: string) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(`SELECT id, shipment_ref, merchant_order_id, origin_region, destination_region, service_type_code, quoted_amount, currency_code, status, created_at FROM shipments WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY created_at DESC LIMIT 500`, [REGISTRY_ORG, status || null]);
    return sim({ shipments: rows, sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('shipments') async createShipment(@Body() b: { shipment_ref?: string; origin_region?: string; destination_region?: string; service_type_code?: string; quoted_amount?: string; currency_code?: string; merchant_order_id?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.shipment_ref || '').trim(); if (!ref) throw fail(400, 'shipment_ref_required');
    const amt = b?.quoted_amount; if (amt && !MONEY.test(amt)) throw fail(400, 'invalid_quoted_amount');
    const id = randomUUID();
    const currency = (b?.currency_code || 'NAD').trim().toUpperCase();
    await getPool().query(`INSERT INTO shipments (id, org_id, shipment_ref, merchant_order_id, origin_region, destination_region, service_type_code, quoted_amount, currency_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'QUOTED',$10)`,
      [id, REGISTRY_ORG, ref, (b?.merchant_order_id && UUID.test(b.merchant_order_id)) ? b.merchant_order_id : null, b?.origin_region || null, b?.destination_region || null, b?.service_type_code || null, amt || null, currency, userOf(h)]);
    await getPool().query(`INSERT INTO shipment_status_log (status_log_id, org_id, shipment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'QUOTED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, shipment_ref: ref, status: 'QUOTED', sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('shipments/:id/transition') async transitionShipment(@Param('id') id: string, @Body() b: { status?: string; reason?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden'); if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (b?.status || '').trim().toUpperCase(); if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(`SELECT status FROM shipments WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (rows.length === 0) throw fail(404, 'shipment_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'shipment_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(`UPDATE shipments SET status=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [newStatus, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO shipment_status_log (status_log_id, org_id, shipment_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, b?.reason || null, userOf(h)]);
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }

  // parcels
  @Post('parcels') async createParcel(@Body() b: { parcel_ref?: string; shipment_id?: string; weight_kg?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.parcel_ref || '').trim(); if (!ref) throw fail(400, 'parcel_ref_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO parcels (id, org_id, parcel_ref, shipment_id, weight_kg, status) VALUES ($1,$2,$3,$4,$5,'QUOTED')`,
      [id, REGISTRY_ORG, ref, (b?.shipment_id && UUID.test(b.shipment_id)) ? b.shipment_id : null, b?.weight_kg || null]);
    await getPool().query(`INSERT INTO parcel_status_log (status_log_id, org_id, parcel_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'QUOTED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, parcel_ref: ref, status: 'QUOTED', sandbox_format_note: SIMULATION_NOTE });
  }

  // vehicles
  @Get('vehicles') async listVehicles(@Headers() h: H, @Query('status') status?: string) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(`SELECT id, vehicle_ref, registration, vehicle_type, region_code, status, created_at FROM vehicles WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY vehicle_ref LIMIT 500`, [REGISTRY_ORG, status || null]);
    return sim({ vehicles: rows, sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('vehicles') async createVehicle(@Body() b: { vehicle_ref?: string; registration?: string; vehicle_type?: string; region_code?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.vehicle_ref || '').trim(); if (!ref) throw fail(400, 'vehicle_ref_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO vehicles (id, org_id, vehicle_ref, registration, vehicle_type, region_code, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'AVAILABLE',$7)`, [id, REGISTRY_ORG, ref, b?.registration || null, b?.vehicle_type || null, b?.region_code || null, userOf(h)]);
    await getPool().query(`INSERT INTO vehicle_status_log (status_log_id, org_id, vehicle_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'AVAILABLE','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, vehicle_ref: ref, status: 'AVAILABLE', sandbox_format_note: SIMULATION_NOTE });
  }

  // manifests
  @Post('manifests') async createManifest(@Body() b: { manifest_ref?: string; vehicle_id?: string; shipment_id?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.manifest_ref || '').trim(); if (!ref) throw fail(400, 'manifest_ref_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO manifests (id, org_id, manifest_ref, vehicle_id, shipment_id, status, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'QUOTED',$6)`,
      [id, REGISTRY_ORG, ref, (b?.vehicle_id && UUID.test(b.vehicle_id)) ? b.vehicle_id : null, (b?.shipment_id && UUID.test(b.shipment_id)) ? b.shipment_id : null, userOf(h)]);
    await getPool().query(`INSERT INTO manifest_status_log (status_log_id, org_id, manifest_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'QUOTED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, manifest_ref: ref, status: 'QUOTED', sandbox_format_note: SIMULATION_NOTE });
  }

  // deliveries
  @Get('deliveries') async listDeliveries(@Headers() h: H, @Query('status') status?: string) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const { rows } = await getPool().query(`SELECT id, delivery_ref, shipment_id, parcel_id, attempt_no, status, proof_of_delivery_ref, cold_chain, created_at FROM deliveries WHERE org_id=$1 AND deleted_at IS NULL AND ($2::text IS NULL OR status=$2) ORDER BY created_at DESC LIMIT 500`, [REGISTRY_ORG, status || null]);
    return sim({ deliveries: rows, sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('deliveries') async createDelivery(@Body() b: { delivery_ref?: string; shipment_id?: string; parcel_id?: string; attempt_no?: number; cold_chain?: boolean; temperature_min_c?: string; temperature_max_c?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.delivery_ref || '').trim(); if (!ref) throw fail(400, 'delivery_ref_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO deliveries (id, org_id, delivery_ref, shipment_id, parcel_id, attempt_no, status, cold_chain, temperature_min_c, temperature_max_c, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'ATTEMPTED',$7,$8,$9,$10)`,
      [id, REGISTRY_ORG, ref, (b?.shipment_id && UUID.test(b.shipment_id)) ? b.shipment_id : null, (b?.parcel_id && UUID.test(b.parcel_id)) ? b.parcel_id : null, b?.attempt_no ?? 1, b?.cold_chain ?? false, b?.temperature_min_c || null, b?.temperature_max_c || null, userOf(h)]);
    await getPool().query(`INSERT INTO delivery_status_log (status_log_id, org_id, delivery_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'ATTEMPTED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, delivery_ref: ref, status: 'ATTEMPTED', sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('deliveries/:id/transition') async transitionDelivery(@Param('id') id: string, @Body() b: { status?: string; reason?: string; proof_of_delivery_ref?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden'); if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (b?.status || '').trim().toUpperCase(); if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(`SELECT status FROM deliveries WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (rows.length === 0) throw fail(404, 'delivery_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'delivery_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(`UPDATE deliveries SET status=$1, proof_of_delivery_ref=COALESCE($2, proof_of_delivery_ref), updated_at=now() WHERE id=$3 AND org_id=$4`, [newStatus, b?.proof_of_delivery_ref || null, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO delivery_status_log (status_log_id, org_id, delivery_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, b?.reason || null, userOf(h)]);
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }

  // trade declarations
  @Post('trade-declarations') async createTrade(@Body() b: { declaration_ref?: string; shipment_id?: string; customs_ref?: string; notes?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.declaration_ref || '').trim(); if (!ref) throw fail(400, 'declaration_ref_required');
    const id = randomUUID();
    await getPool().query(`INSERT INTO trade_declarations (id, org_id, declaration_ref, shipment_id, customs_ref, status, notes, created_by_user_id) VALUES ($1,$2,$3,$4,$5,'DECLARED',$6,$7)`,
      [id, REGISTRY_ORG, ref, (b?.shipment_id && UUID.test(b.shipment_id)) ? b.shipment_id : null, b?.customs_ref || null, b?.notes || null, userOf(h)]);
    await getPool().query(`INSERT INTO trade_declaration_status_log (status_log_id, org_id, trade_declaration_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'DECLARED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, declaration_ref: ref, status: 'DECLARED', sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('trade-declarations/:id/transition') async transitionTrade(@Param('id') id: string, @Body() b: { status?: string; reason?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden'); if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (b?.status || '').trim().toUpperCase(); if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(`SELECT status FROM trade_declarations WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (rows.length === 0) throw fail(404, 'trade_declaration_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'trade_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(`UPDATE trade_declarations SET status=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [newStatus, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO trade_declaration_status_log (status_log_id, org_id, trade_declaration_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, b?.reason || null, userOf(h)]);
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }

  // returns
  @Post('returns') async createReturn(@Body() b: { return_ref?: string; shipment_id?: string; merchant_order_id?: string; reason?: string; refund_amount?: string; currency_code?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden');
    const ref = (b?.return_ref || '').trim(); if (!ref) throw fail(400, 'return_ref_required');
    const amt = b?.refund_amount; if (amt && !MONEY.test(amt)) throw fail(400, 'invalid_refund_amount');
    const id = randomUUID();
    const currency = (b?.currency_code || 'NAD').trim().toUpperCase();
    await getPool().query(`INSERT INTO returns (id, org_id, return_ref, shipment_id, merchant_order_id, reason, status, refund_amount, currency_code, created_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,'REQUESTED',$7,$8,$9)`,
      [id, REGISTRY_ORG, ref, (b?.shipment_id && UUID.test(b.shipment_id)) ? b.shipment_id : null, (b?.merchant_order_id && UUID.test(b.merchant_order_id)) ? b.merchant_order_id : null, b?.reason || null, amt || null, currency, userOf(h)]);
    await getPool().query(`INSERT INTO return_status_log (status_log_id, org_id, return_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'REQUESTED','created',$4)`, [randomUUID(), REGISTRY_ORG, id, userOf(h)]);
    return sim({ id, return_ref: ref, status: 'REQUESTED', sandbox_format_note: SIMULATION_NOTE });
  }
  @Post('returns/:id/transition') async transitionReturn(@Param('id') id: string, @Body() b: { status?: string; reason?: string }, @Headers() h: H) {
    if (!allow(h)) throw fail(403, 'forbidden'); if (!UUID.test(id)) throw fail(400, 'invalid_id');
    const newStatus = (b?.status || '').trim().toUpperCase(); if (!newStatus) throw fail(400, 'status_required');
    const { rows } = await getPool().query(`SELECT status FROM returns WHERE id=$1 AND org_id=$2 AND deleted_at IS NULL`, [id, REGISTRY_ORG]);
    if (rows.length === 0) throw fail(404, 'return_not_found');
    const oldStatus = rows[0].status;
    const allowed = await allowedNext(getPool(), 'return_status', oldStatus);
    if (!allowed.includes(newStatus)) throw fail(409, 'invalid_transition', { from: oldStatus, to: newStatus, allowed });
    await getPool().query(`UPDATE returns SET status=$1, updated_at=now() WHERE id=$2 AND org_id=$3`, [newStatus, id, REGISTRY_ORG]);
    await getPool().query(`INSERT INTO return_status_log (status_log_id, org_id, return_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), REGISTRY_ORG, id, oldStatus, newStatus, b?.reason || null, userOf(h)]);
    return sim({ id, old_status: oldStatus, new_status: newStatus, sandbox_format_note: SIMULATION_NOTE });
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => { process.stderr.write(`${String(e)}\n`); process.exit(1); });
