import { startService } from '@buffrsandbox/service-kit';

import { Body, Controller, ForbiddenException, Get, Headers, Module, Param, Post, Query } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { allowedNext, getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

const SERVICE_NAME = 'compliance-task-service';
const PORT = 3065;

type Headers_ = Record<string, string | undefined>;

const orgOf = (id?: string) => id || PLATFORM_OPERATOR_ORG_ID;

function requireAuthority(headers: Headers_): void {
  if (headers['x-auth-trust-mode'] === 'service') return;
  const roles = ['REGULATOR', 'PLATFORM_ADMIN'];
  if (!headers['x-user-id'] || !roles.includes(String(headers['x-member-role'] || ''))) {
    throw new ForbiddenException('compliance_task_authority_action_requires_a_regulator_or_platform_admin');
  }
}

async function audit(org: string, eventType: string, resourceType: string, resourceId: string, payload: Record<string, unknown>): Promise<void> {
  await recordAuditEvent({ orgId: org, eventType, resourceType, resourceId, payload });
}

async function oneOf(table: string, org: string, id: string): Promise<Record<string, any> | null> {
  const { rows } = await getPool().query(`SELECT * FROM ${table} WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org]);
  return rows[0] || null;
}

async function codes(domain: string): Promise<string[]> {
  const { rows } = await getPool().query(`SELECT code FROM type_definition WHERE domain = $1 AND active = true ORDER BY sort_order`, [domain]);
  return rows.map((r) => r.code as string);
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: PORT, note: 'Simulation. No connection to real compliance systems.' };
  }

  @Get('task-types')
  async taskTypes() {
    return { task_types: await codes('compliance_task_type') };
  }

  @Get('task-priorities')
  async taskPriorities() {
    return { priorities: await codes('compliance_task_priority') };
  }

  @Post('tasks')
  async createTask(
    @Body() body: { title?: string; description?: string; taskTypeCode?: string; priorityCode?: string; dueDate?: string; assignedToUserId?: string; relatedReportId?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    if (!body?.title?.trim()) return { error: 'title_required' };
    const types = await codes('compliance_task_type');
    const type = body.taskTypeCode || 'OTHER';
    if (!types.includes(type)) return { error: 'invalid_task_type_code', valid: types };
    const priorities = await codes('compliance_task_priority');
    const priority = body.priorityCode || 'MEDIUM';
    if (!priorities.includes(priority)) return { error: 'invalid_priority_code', valid: priorities };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO compliance_tasks (id, org_id, title, description, task_type_code, priority_code, due_date, assigned_to_user_id, related_report_id, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN')`,
      [id, org, body.title.trim(), body.description || null, type, priority, body.dueDate || null, body.assignedToUserId || null, body.relatedReportId || null],
    );
    await getPool().query(
      `INSERT INTO compliance_task_status_log (status_log_id, org_id, compliance_task_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1,$2,$3,NULL,'OPEN',$4,$5)`,
      [randomUUID(), org, id, 'created', userId || null],
    );
    await audit(org, 'COMPLIANCE_TASK_CREATED', 'compliance_task', id, { title: body.title.trim(), task_type: type });
    return { id, status: 'OPEN', task_type_code: type, priority_code: priority };
  }

  @Get('tasks')
  async listTasks(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const params: unknown[] = [org];
    let sql = `SELECT id, title, task_type_code, priority_code, due_date, assigned_to_user_id, related_report_id, status, created_at FROM compliance_tasks WHERE org_id = $1 AND deleted_at IS NULL`;
    if (status) {
      params.push(status.toUpperCase());
      sql += ` AND status = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { tasks: rows };
  }

  @Get('tasks/:id')
  async getTask(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const t = await oneOf('compliance_tasks', org, id);
    return t || { error: 'task_not_found' };
  }

  @Post('tasks/:id/status')
  async taskStatus(
    @Param('id') id: string,
    @Body() body: { status?: string; reason?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Headers_ = {},
  ) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const t = await oneOf('compliance_tasks', org, id);
    if (!t) return { error: 'task_not_found' };
    const to = String(body?.status || '').toUpperCase();
    const from = t.status;
    const allowed = await allowedNext(getPool(), 'compliance_task_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(
      `INSERT INTO compliance_task_status_log (status_log_id, org_id, compliance_task_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [randomUUID(), org, id, from, to, body?.reason || to.toLowerCase(), userId || null],
    );
    await getPool().query(`UPDATE compliance_tasks SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    await audit(org, 'COMPLIANCE_TASK_STATUS_CHANGED', 'compliance_task', id, { from, to });
    return { id, status: to };
  }


  @Get('frameworks')
  async frameworks() {
    const { rows } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'compliance_framework' AND active = true ORDER BY sort_order`);
    return { frameworks: rows };
  }

  @Post('frameworks')
  async createFramework(@Body() body: { code?: string; label?: string; metadata?: Record<string, unknown> }, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    if (!body?.code?.trim() || !body?.label?.trim()) return { error: 'code_and_label_required' };
    const code = body.code.trim().toUpperCase();
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'compliance_framework',$2,$3,100,true,$4) ON CONFLICT (domain, code) DO NOTHING`,
      [id, code, body.label.trim(), body.metadata || {}],
    );
    await audit(org, 'COMPLIANCE_FRAMEWORK_CREATED', 'compliance_framework', id, { code, label: body.label.trim() });
    return { code, status: 'ACTIVE' };
  }

  @Get('requirements')
  async requirements(@Query('frameworkCode') frameworkCode?: string) {
    const params: unknown[] = ['compliance_requirement'];
    let sql = `SELECT code, label, metadata FROM type_definition WHERE domain = $1 AND active = true`;
    if (frameworkCode) {
      params.push(frameworkCode.toUpperCase());
      sql += ` AND metadata->>'framework_code' = $${params.length}`;
    }
    sql += ` ORDER BY sort_order`;
    const { rows } = await getPool().query(sql, params);
    return { requirements: rows };
  }

  @Post('requirements')
  async createRequirement(@Body() body: { code?: string; label?: string; frameworkCode?: string; metadata?: Record<string, unknown> }, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    if (!body?.code?.trim() || !body?.label?.trim()) return { error: 'code_and_label_required' };
    const code = body.code.trim().toUpperCase();
    const metadata = { ...(body.metadata || {}), framework_code: body.frameworkCode?.trim().toUpperCase() || null };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES ($1,'compliance_requirement',$2,$3,100,true,$4) ON CONFLICT (domain, code) DO NOTHING`,
      [id, code, body.label.trim(), metadata],
    );
    await audit(org, 'COMPLIANCE_REQUIREMENT_CREATED', 'compliance_requirement', id, { code, label: body.label.trim(), framework_code: metadata.framework_code });
    return { code, status: 'ACTIVE' };
  }

  @Get('gap-assessment')
  async gapAssessment(@Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const { rows: frameworks } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'compliance_framework' AND active = true ORDER BY sort_order`);
    const { rows: requirements } = await getPool().query(`SELECT code, label, metadata FROM type_definition WHERE domain = 'compliance_requirement' AND active = true ORDER BY sort_order`);
    const { rows: tasks } = await getPool().query(`SELECT id, title, task_type_code, status FROM compliance_tasks WHERE org_id = $1 AND deleted_at IS NULL`, [org]);
    return { frameworks, requirements, tasks, summary: { frameworks: frameworks.length, requirements: requirements.length, tasks: tasks.length } };
  }

  @Post('requirements/:code/tasks')
  async requirementTask(@Param('code') code: string, @Body() body: { title?: string; priorityCode?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    const title = body?.title?.trim() || `Requirement ${code.toUpperCase()}`;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO compliance_tasks (id, org_id, title, description, task_type_code, priority_code, status) VALUES ($1,$2,$3,$4,'OTHER',$5,'OPEN')`,
      [id, org, title, `Linked to requirement ${code.toUpperCase()}`, body?.priorityCode?.toUpperCase() || 'MEDIUM'],
    );
    await getPool().query(
      `INSERT INTO compliance_task_status_log (status_log_id, org_id, compliance_task_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'OPEN','created from requirement',$4)`,
      [randomUUID(), org, id, userId || null],
    );
    await audit(org, 'COMPLIANCE_TASK_CREATED', 'compliance_task', id, { requirement_code: code.toUpperCase() });
    return { id, status: 'OPEN', requirement_code: code.toUpperCase() };
  }


  @Post('assessments')
  async createAssessment(@Body() body: { products?: string[]; regulators?: string[] }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const org = orgOf(orgId);
    const products = (body?.products || []).map((p) => String(p).trim().toUpperCase()).filter(Boolean);
    const regulators = (body?.regulators || []).map((r) => String(r).trim().toUpperCase()).filter(Boolean);
    if (products.length === 0 || regulators.length === 0) return { error: 'products_and_regulators_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO compliance_tasks (id, org_id, title, description, task_type_code, priority_code, status) VALUES ($1,$2,$3,$4,'OTHER','MEDIUM','OPEN')`,
      [id, org, `Multi-regulator assessment: ${products.join(', ')} x ${regulators.join(', ')}`, `Products: ${products.join(', ')}; Regulators: ${regulators.join(', ')}`],
    );
    await getPool().query(
      `INSERT INTO compliance_task_status_log (status_log_id, org_id, compliance_task_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1,$2,$3,NULL,'OPEN','assessment created',$4)`,
      [randomUUID(), org, id, userId || null],
    );
    await audit(org, 'COMPLIANCE_ASSESSMENT_CREATED', 'compliance_task', id, { products, regulators });
    return { id, status: 'OPEN', products, regulators };
  }

  @Get('template-statuses')
  async templateStatuses() {
    return { statuses: await codes('reporting_template_status') };
  }

  @Post('templates')
  async createTemplate(
    @Body() body: { templateCode?: string; name?: string; reportTypeCode?: string; body?: Record<string, unknown>; version?: number },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const org = orgOf(orgId);
    if (!body?.templateCode?.trim()) return { error: 'template_code_required' };
    if (!body?.name?.trim()) return { error: 'name_required' };
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO reporting_templates (id, org_id, template_code, name, report_type_code, body, version, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'DRAFT')`,
      [id, org, body.templateCode.trim().toUpperCase(), body.name.trim(), body.reportTypeCode?.toUpperCase() || null, body.body || {}, body.version || 1],
    );
    await audit(org, 'REPORTING_TEMPLATE_CREATED', 'reporting_template', id, { template_code: body.templateCode.trim().toUpperCase() });
    return { id, status: 'DRAFT', template_code: body.templateCode.trim().toUpperCase() };
  }

  @Get('templates')
  async listTemplates(@Query('status') status?: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const params: unknown[] = [org];
    let sql = `SELECT id, template_code, name, report_type_code, version, status, created_at FROM reporting_templates WHERE org_id = $1 AND deleted_at IS NULL`;
    if (status) {
      params.push(status.toUpperCase());
      sql += ` AND status = $${params.length}`;
    }
    sql += ` ORDER BY created_at DESC`;
    const { rows } = await getPool().query(sql, params);
    return { templates: rows };
  }

  @Get('templates/:id')
  async getTemplate(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgOf(orgId);
    const t = await oneOf('reporting_templates', org, id);
    return t || { error: 'template_not_found' };
  }

  @Post('templates/:id/status')
  async templateStatus(
    @Param('id') id: string,
    @Body() body: { status?: string; reason?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
    @Headers() headers: Headers_ = {},
  ) {
    requireAuthority(headers);
    const org = orgOf(orgId);
    const t = await oneOf('reporting_templates', org, id);
    if (!t) return { error: 'template_not_found' };
    const to = String(body?.status || '').toUpperCase();
    const from = t.status;
    const allowed = await allowedNext(getPool(), 'reporting_template_status', from);
    if (!allowed.includes(to)) return { error: 'invalid_transition', from, to, allowed };
    await getPool().query(`UPDATE reporting_templates SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [to, id, org]);
    await audit(org, 'REPORTING_TEMPLATE_STATUS_CHANGED', 'reporting_template', id, { from, to });
    return { id, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

startService(AppModule, { name: SERVICE_NAME, port: PORT, requiredEnv: ['SANDBOX_SERVICE_TOKEN'] }).catch((e) => {
  process.stderr.write(`${String(e)}\n`);
  process.exit(1);
});
