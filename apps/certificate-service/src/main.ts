import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID, randomBytes } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Simulated digital-certificate issuance/validation/revocation. "digital
 * certificate" per Electronic Transactions Act 4 of 2019 s.1: data/device
 * enabling verification that a data message was sent/created by a specific
 * person, issued by a third party. Owns: digital_certificates,
 * digital_certificate_status_log, certificate_status_checks (0052).
 */
const SERVICE_NAME = 'certificate-service';
const UPSTREAM_PKI = process.env.UPSTREAM_PKI || 'http://127.0.0.1:3041';

async function writeStatusLog(
  orgId: string,
  certificateId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO digital_certificate_status_log
       (status_log_id, org_id, certificate_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, certificateId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3042 };
  }

  @Post('certificates')
  async issue(
    @Body()
    body: {
      subject_name: string;
      subject_org_id?: string;
      csp_accreditation_id?: string;
      not_after?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.subject_name) return { error: 'subject_name_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;

    if (body.csp_accreditation_id) {
      try {
        const r = await fetch(`${UPSTREAM_PKI}/accreditations/${body.csp_accreditation_id}`);
        const data = (await r.json()) as { status?: string; error?: string };
        if (!r.ok || data.error) {
          return { error: 'accreditation_not_found', csp_accreditation_id: body.csp_accreditation_id };
        }
        if (data.status !== 'ACCREDITED') {
          return { error: 'accreditation_not_active', status: data.status, csp_accreditation_id: body.csp_accreditation_id };
        }
      } catch (e: unknown) {
        return { error: 'pki_upstream_unavailable', detail: e instanceof Error ? e.message : String(e) };
      }
    }

    const id = randomUUID();
    const serialNumber = randomBytes(8).toString('hex').toUpperCase();
    const fingerprint = randomBytes(32).toString('hex');
    const notAfter = body.not_after || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    await getPool().query(
      `INSERT INTO digital_certificates
         (id, org_id, subject_name, subject_org_id, csp_accreditation_id, serial_number,
          public_key_fingerprint, status, not_after)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ISSUED', $8)`,
      [
        id,
        org,
        body.subject_name,
        body.subject_org_id || null,
        body.csp_accreditation_id || null,
        serialNumber,
        fingerprint,
        notAfter,
      ],
    );
    await writeStatusLog(org, id, null, 'ISSUED', 'certificate_issued');
    return { id, serial_number: serialNumber, status: 'ISSUED', not_after: notAfter };
  }

  @Get('certificates')
  async list(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, subject_name, serial_number, status, not_before, not_after, created_at
       FROM digital_certificates
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [org],
    );
    return { certificates: rows };
  }

  /** OCSP-style status lookup -- logs every check to certificate_status_checks. */
  @Get('certificates/:serial')
  async status(@Param('serial') serial: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, subject_name, serial_number, status, not_before, not_after, revocation_reason, revoked_at
       FROM digital_certificates
       WHERE serial_number = $1 AND deleted_at IS NULL`,
      [serial],
    );
    const statusReturned = rows.length === 0 ? 'UNKNOWN' : rows[0].status;
    await getPool().query(
      `INSERT INTO certificate_status_checks (id, org_id, serial_number, status_returned, requester_ref)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), org, serial, statusReturned, orgId || null],
    );
    if (rows.length === 0) return { error: 'certificate_not_found', serial_number: serial };
    return rows[0];
  }

  @Post('certificates/:serial/suspend')
  async suspend(@Param('serial') serial: string, @Headers('x-org-id') orgId?: string) {
    return this.transition(serial, 'ISSUED', 'SUSPENDED', orgId, 'suspended');
  }

  @Post('certificates/:serial/revoke')
  async revoke(
    @Param('serial') serial: string,
    @Body() body: { reason?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT id, status FROM digital_certificates WHERE serial_number = $1 AND deleted_at IS NULL`,
      [serial],
    );
    if (current.rowCount === 0) return { error: 'certificate_not_found' };
    if (!['ISSUED', 'SUSPENDED'].includes(current.rows[0].status)) {
      return { error: 'invalid_transition', current_status: current.rows[0].status };
    }
    await getPool().query(
      `UPDATE digital_certificates
       SET status = 'REVOKED', revocation_reason = $1, revoked_at = now(), updated_at = now()
       WHERE id = $2`,
      [body?.reason || null, current.rows[0].id],
    );
    await writeStatusLog(org, current.rows[0].id, current.rows[0].status, 'REVOKED', body?.reason || 'revoked');
    return { serial_number: serial, status: 'REVOKED' };
  }

  private async transition(
    serial: string,
    from: string,
    to: string,
    orgId: string | undefined,
    reason: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT id, status FROM digital_certificates WHERE serial_number = $1 AND deleted_at IS NULL`,
      [serial],
    );
    if (current.rowCount === 0) return { error: 'certificate_not_found' };
    if (current.rows[0].status !== from) {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: from };
    }
    await getPool().query(`UPDATE digital_certificates SET status = $1, updated_at = now() WHERE id = $2`, [
      to,
      current.rows[0].id,
    ]);
    await writeStatusLog(org, current.rows[0].id, from, to, reason);
    return { serial_number: serial, status: to };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(3042, '0.0.0.0');
  console.log('certificate-service listening on 3042');
}
bootstrap();
