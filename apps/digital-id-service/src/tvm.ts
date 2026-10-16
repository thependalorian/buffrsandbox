import { BadRequestException, Body, Controller, ForbiddenException, Headers, NotFoundException, Param, Post } from '@nestjs/common';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { serviceJson } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';

/**
 * Triangular verification of a digital-ID applicant, in a fixed order: the customer's consent, then the statistics agency (is the
 * address a real region and constituency pair), then the population register (is the person matched), then proof of life (may they be
 * paid). Each step is a call to the service that owns it. The outcome is ACTIVE, FLAGGED_MANUAL_REVIEW or FAILED, with the reason of
 * every step that did not pass. The verification must already be VERIFIED, and a data-share consent for ID_VERIFICATION_RESULT must be
 * GRANTED and unexpired: nothing is read from the registers without it, and the share is recorded on the consent.
 */
const U = {
  consent: process.env.UPSTREAM_CONSENTS || 'http://127.0.0.1:3048',
  nsa: process.env.UPSTREAM_NSA || 'http://127.0.0.1:3053',
  nprs: process.env.UPSTREAM_NPRS || 'http://127.0.0.1:3052',
  pol: process.env.UPSTREAM_PROOF_OF_LIFE || 'http://127.0.0.1:3054',
};
type Step = { step: string; ok: boolean; detail: Record<string, unknown> };

@Controller('verifications')
export class TvmController {
  @Post(':id/registry-check')
  async run(
    @Param('id') id: string,
    @Body() body: { national_id?: string; region_code?: string; constituency_code?: string; consent_id?: string },
    @Headers('x-org-id') org = PLATFORM_OPERATOR_ORG_ID,
    @Headers('x-nprs-fault') fault?: string,
  ) {
    if (!body?.national_id || !body?.region_code || !body?.constituency_code || !body?.consent_id) {
      throw new BadRequestException({ error: 'national_id_region_code_constituency_code_and_consent_id_required' });
    }
    const v = (await getPool().query(`SELECT status FROM id_verification_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, org])).rows[0];
    if (!v) throw new NotFoundException({ error: 'verification_not_found' });
    if (v.status !== 'VERIFIED') throw new ForbiddenException({ error: 'verification_not_verified', status: v.status });

    const h = { 'content-type': 'application/json', 'x-org-id': org };
    const steps: Step[] = [];

    const consent = await serviceJson<{ status?: string; scope_code?: string; expires_at?: string | null; error?: string }>(`${U.consent}/consents/${body.consent_id}`, { headers: h });
    const c = consent.data;
    const consentOk = consent.ok && c?.status === 'GRANTED' && c.scope_code === 'ID_VERIFICATION_RESULT' && (!c.expires_at || new Date(c.expires_at).getTime() > Date.now());
    if (!consentOk) throw new ForbiddenException({ error: 'consent_required', detail: 'a granted, unexpired ID_VERIFICATION_RESULT consent is needed before the registers are read', consent_status: c?.status ?? null });
    steps.push({ step: 'CONSENT', ok: true, detail: { consent_id: body.consent_id } });

    const geo = await serviceJson<{ valid?: boolean; reason?: string }>(`${U.nsa}/geo/validate`, { method: 'POST', headers: h, body: JSON.stringify({ region_code: body.region_code, constituency_code: body.constituency_code }) });
    steps.push({ step: 'ADDRESS_GEOGRAPHY', ok: geo.data?.valid === true, detail: { reason: geo.data?.reason ?? null } });
    if (!geo.ok) return this.finish(org, id, body.consent_id, steps, 'FAILED', 'statistics agency unavailable');

    const match = await serviceJson<{ result?: string; subject_ref?: string | null }>(`${U.nprs}/match`, {
      method: 'POST', headers: { ...h, ...(fault ? { 'x-nprs-fault': fault } : {}) }, body: JSON.stringify({ national_id: body.national_id, id_verification_request_id: id }),
    });
    const result = match.data?.result ?? 'PENDING';
    steps.push({ step: 'IDENTITY_MATCH', ok: result === 'MATCHED', detail: { result } });
    if (!match.ok) return this.finish(org, id, body.consent_id, steps, 'FAILED', 'population register unavailable');

    let clearance: { cleared?: boolean; reasons?: string[]; life_status?: string } = {};
    if (match.data?.subject_ref) {
      clearance = (await serviceJson(`${U.pol}/subjects/${match.data.subject_ref}/payment-clearance`, { headers: h })).data ?? {};
    }
    steps.push({ step: 'PROOF_OF_LIFE', ok: clearance.cleared === true, detail: { life_status: clearance.life_status ?? null, reasons: clearance.reasons ?? ['NO_SUBJECT'] } });

    const failedGeography = !steps[1].ok;
    // A wrong place or an unknown person fails outright; anything else that did not pass (death signal, stale or pending match, overdue life check) needs a person to look.
    const outcome = failedGeography || result === 'NOT_FOUND' ? 'FAILED' : steps.every((s) => s.ok) ? 'ACTIVE' : 'FLAGGED_MANUAL_REVIEW';
    return this.finish(org, id, body.consent_id, steps, outcome, outcome === 'ACTIVE' ? 'all steps passed' : 'a step did not pass');
  }

  /** Records the check and the share on the consent, then returns the sequence. */
  private async finish(org: string, id: string, consentId: string, steps: Step[], outcome: string, why: string) {
    await recordAuditEvent({ orgId: org, eventType: 'ID_TVM_CHECK', resourceType: 'id_verification_request', resourceId: id, payload: { outcome, why, steps: steps.map((s) => ({ step: s.step, ok: s.ok })) } });
    await getPool().query(`INSERT INTO id_verification_checks (id, org_id, request_id, requester_ref, status_returned) VALUES ($1, $2, $3, 'tvm', $4)`, [randomUUID(), org, id, outcome]);
    const share = await serviceJson(`${U.consent}/consents/${consentId}/share`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-org-id': org }, body: JSON.stringify({ shared_resource_type: 'ID_VERIFICATION_RESULT', shared_resource_ref: id }),
    });
    return { verification_id: id, outcome, why, steps, shared_under_consent: consentId, share_recorded: share.ok };
  }
}
