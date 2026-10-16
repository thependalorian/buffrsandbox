import { corsOptions, enforceBootGuard, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Electronic-signature creation/verification. Three-tier hierarchy per
 * Electronic Transactions Act 4 of 2019 s.1/s.20: ORDINARY, ADVANCED
 * (unique to signer, sole control, detects change), RECOGNISED (an advanced
 * signature meeting s.20(3) requirements -- the highest legal tier). ADVANCED
 * and RECOGNISED require a currently-ISSUED digital certificate.
 * Owns: electronic_signatures, electronic_signature_status_log,
 * electronic_signature_verifications (0053).
 */
const SERVICE_NAME = 'esignature-service';
const UPSTREAM_CERTIFICATES = process.env.UPSTREAM_CERTIFICATES || 'http://127.0.0.1:3042';
const SIGNATURE_LEVELS = ['ORDINARY', 'ADVANCED', 'RECOGNISED'];
const CERTIFICATE_REQUIRED_LEVELS = ['ADVANCED', 'RECOGNISED'];

async function writeStatusLog(
  orgId: string,
  signatureId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO electronic_signature_status_log
       (status_log_id, org_id, signature_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, signatureId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3043 };
  }

  @Post('signatures')
  async create(
    @Body()
    body: {
      signer_name: string;
      signer_org_id?: string;
      document_reference: string;
      signature_level?: string;
      certificate_serial?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.signer_name || !body?.document_reference) {
      return { error: 'signer_name_and_document_reference_required' };
    }
    const level = body.signature_level || 'ORDINARY';
    if (!SIGNATURE_LEVELS.includes(level)) {
      return { error: 'invalid_signature_level', valid: SIGNATURE_LEVELS };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;

    let certificateId: string | null = null;
    if (CERTIFICATE_REQUIRED_LEVELS.includes(level)) {
      if (!body.certificate_serial) {
        return { error: 'certificate_serial_required', note: `${level} requires a currently-ISSUED digital certificate` };
      }
      try {
        const r = await serviceFetch(`${UPSTREAM_CERTIFICATES}/certificates/${body.certificate_serial}`);
        const data = (await r.json()) as { id?: string; status?: string; error?: string };
        if (!r.ok || data.error) {
          return { error: 'certificate_not_found', certificate_serial: body.certificate_serial };
        }
        if (data.status !== 'ISSUED') {
          return { error: 'certificate_not_issued', status: data.status };
        }
        certificateId = data.id || null;
      } catch (e: unknown) {
        return { error: 'certificate_upstream_unavailable', detail: e instanceof Error ? e.message : String(e) };
      }
    }

    const id = randomUUID();
    await getPool().query(
      `INSERT INTO electronic_signatures
         (id, org_id, signer_name, signer_org_id, document_reference, signature_level,
          certificate_id, signature_payload, status, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'CREATED', $9)`,
      [
        id,
        org,
        body.signer_name,
        body.signer_org_id || null,
        body.document_reference,
        level,
        certificateId,
        JSON.stringify({ simulated: true }),
        JSON.stringify(body.certificate_serial ? { certificate_serial: body.certificate_serial } : {}),
      ],
    );
    await writeStatusLog(org, id, null, 'CREATED', 'signature_created');
    return { id, status: 'CREATED', signature_level: level };
  }

  // Added for the console's Digital Trust page (docs/DESIGN_SYSTEM.md
  // Section 2.3/3.5) -- the other two DigiNam PKI cluster services already
  // had a list endpoint (pki-service's public accreditations database,
  // certificate-service's GET /certificates); this one didn't, so the
  // console had no honest way to list signatures without one.
  @Get('signatures')
  async list(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, signer_name, document_reference, signature_level, certificate_id, status, created_at
       FROM electronic_signatures
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 100`,
      [org],
    );
    return { signatures: rows };
  }

  @Get('signatures/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, signer_name, document_reference, signature_level, certificate_id, status, metadata, created_at
       FROM electronic_signatures
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'signature_not_found' };
    return rows[0];
  }

  /**
   * Relying-party DigiNam evidence gate (PIS / OB authorize / consent-manager).
   * Owns the ADVANCED/RECOGNISED rule here — consumers must not re-implement level checks.
   * Query: min_level=ADVANCED (default) | RECOGNISED | ORDINARY
   */
  @Get('signatures/:id/evidence-check')
  async evidenceCheck(
    @Param('id') id: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-requester-ref') requesterRef?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, signature_level, status, certificate_id, metadata
       FROM electronic_signatures
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) {
      return { ok: false, error: 'diginam_signature_not_found', electronic_signature_id: id };
    }
    const row = rows[0];
    const level = String(row.signature_level || '');
    if (!CERTIFICATE_REQUIRED_LEVELS.includes(level)) {
      return {
        ok: false,
        error: 'diginam_signature_level_insufficient',
        signature_level: level,
        note: 'DigiNam payment/consent evidence requires ADVANCED or RECOGNISED',
        requester_ref: requesterRef || null,
      };
    }
    return {
      ok: true,
      evidence: {
        electronic_signature_id: row.id,
        signature_level: level,
        signature_status: row.status,
        certificate_id: row.certificate_id,
      },
      note: 'Sandbox DigiNam simulation evidence — not a real CRAN trust assertion',
      requester_ref: requesterRef || null,
    };
  }

  @Post('signatures/:id/verify')
  async verify(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT id, signature_level, metadata, status FROM electronic_signatures
       WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'signature_not_found' };
    const row = current.rows[0];
    const certificateSerial = row.metadata?.certificate_serial as string | undefined;

    let result: 'VALID' | 'INVALID' | 'INDETERMINATE' = 'VALID';
    if (CERTIFICATE_REQUIRED_LEVELS.includes(row.signature_level) && certificateSerial) {
      try {
        const r = await serviceFetch(`${UPSTREAM_CERTIFICATES}/certificates/${certificateSerial}`);
        const data = (await r.json()) as { status?: string; error?: string };
        result = !r.ok || data.error ? 'INDETERMINATE' : data.status === 'ISSUED' ? 'VALID' : 'INVALID';
      } catch {
        result = 'INDETERMINATE';
      }
    }

    await getPool().query(
      `INSERT INTO electronic_signature_verifications (id, org_id, signature_id, result, verifier_ref)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), org, id, result, orgId || null],
    );

    const newStatus = result === 'VALID' ? 'VERIFIED' : result === 'INVALID' ? 'INVALID' : row.status;
    if (newStatus !== row.status) {
      await getPool().query(`UPDATE electronic_signatures SET status = $1, updated_at = now() WHERE id = $2 AND org_id = $3`, [
        newStatus,
        id, org]);
      await writeStatusLog(org, id, row.status, newStatus, `verification_result_${result}`);
    }

    return { signature_id: id, result, status: newStatus };
  }

  @Get('signatures/:id/verifications')
  async verifications(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, result, verifier_ref, verified_at
       FROM electronic_signature_verifications
       WHERE signature_id = $1 AND org_id = $2 ORDER BY verified_at DESC`,
      [id, (orgId || PLATFORM_OPERATOR_ORG_ID)],
    );
    return { verifications: rows };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('esignature-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'esignature-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3043, '0.0.0.0');
  console.log('esignature-service listening on 3043');
}
bootstrap();
