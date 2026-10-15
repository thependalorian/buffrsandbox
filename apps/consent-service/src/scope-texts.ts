import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { recordAuditEvent } from '@buffrsandbox/audit';
import { requirePlatformAdmin } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

/**
 * Plain-language text for each permission, per language. A translation is shown to customers only after a named reviewer marked it
 * REVIEWED; until then the English text is served and the response says so. English is the source language and needs no review.
 */
const SHOWN = ['REVIEWED', 'NOT_REQUIRED'];
const LOCALES = ['en', 'af', 'hz'];

export type ScopeText = {
  scope: string; locale_requested: string; locale_served: string; fallback: boolean;
  title: string; description: string; risk: string; example: string | null;
};

export async function scopeTexts(scopes: string[], locale: string): Promise<ScopeText[]> {
  const wanted = LOCALES.includes(locale) ? locale : 'en';
  const codes = scopes.flatMap((s) => [`${s}/${wanted}`, `${s}/en`]);
  const { rows } = await getPool().query(
    `SELECT code, label, metadata FROM type_definition WHERE domain = 'consent_scope_text' AND active = true AND code = ANY($1::text[])`,
    [codes],
  );
  const byCode = new Map(rows.map((r) => [r.code as string, r]));
  return scopes.map((scope) => {
    const local = byCode.get(`${scope}/${wanted}`);
    const row = local && SHOWN.includes(local.metadata.review_status) ? local : byCode.get(`${scope}/en`);
    if (!row) return { scope, locale_requested: wanted, locale_served: 'en', fallback: wanted !== 'en', title: scope, description: 'An unrecognised permission', risk: 'high', example: null };
    const served = row === local ? wanted : 'en';
    return { scope, locale_requested: wanted, locale_served: served, fallback: served !== wanted, title: row.label, description: row.metadata.description, risk: row.metadata.risk, example: row.metadata.example ?? null };
  });
}

@Controller('scope-texts')
export class ScopeTextsController {
  @Get()
  async list(@Query('scopes') scopes?: string, @Query('locale') locale?: string) {
    const list = (scopes ?? '').split(/[\s,]+/).filter(Boolean);
    if (list.length === 0 || list.length > 20) throw new BadRequestException({ error: 'one_to_twenty_scopes_required' });
    return { texts: await scopeTexts(list, locale ?? 'en') };
  }

  @Get('review-queue')
  async queue(@Headers('x-member-role') role?: string) {
    if (!requirePlatformAdmin(role)) throw new ForbiddenException({ error: 'forbidden', detail: 'PLATFORM_ADMIN role required' });
    const { rows } = await getPool().query(
      `SELECT code, label, metadata FROM type_definition WHERE domain = 'consent_scope_text' AND active = true AND metadata->>'review_status' IN ('UNREVIEWED', 'REJECTED') ORDER BY code`,
    );
    return { texts: rows.map((r) => ({ scope: r.metadata.scope, locale: r.metadata.locale, title: r.label, description: r.metadata.description, review_status: r.metadata.review_status, source: r.metadata.source })) };
  }

  /** A named person who reads the language records their decision. Audit first: if the audit write fails the decision is not recorded. */
  @Post(':scope/:locale/review')
  async review(
    @Param('scope') scope: string, @Param('locale') locale: string,
    @Body() body: { decision?: string; notes?: string },
    @Headers('x-member-role') role?: string, @Headers('x-user-id') userId?: string,
  ) {
    if (!requirePlatformAdmin(role) || !userId) throw new ForbiddenException({ error: 'forbidden', detail: 'a signed-in PLATFORM_ADMIN is required' });
    if (!['REVIEWED', 'REJECTED'].includes(body?.decision ?? '') || !body.notes?.trim()) throw new BadRequestException({ error: 'decision_and_notes_required', allowed: ['REVIEWED', 'REJECTED'] });
    if (locale === 'en') throw new BadRequestException({ error: 'source_language_needs_no_review' });
    const code = `${scope}/${locale}`;
    const found = await getPool().query(`SELECT metadata FROM type_definition WHERE domain = 'consent_scope_text' AND code = $1 AND active = true`, [code]);
    if (found.rowCount === 0) throw new NotFoundException({ error: 'text_not_found' });
    await recordAuditEvent({
      orgId: PLATFORM_OPERATOR_ORG_ID, eventType: 'CONSENT_TEXT_REVIEW', resourceType: 'consent_scope_text', resourceId: code,
      payload: { old_status: found.rows[0].metadata.review_status, new_status: body.decision, reviewer_user_id: userId, notes: body.notes },
    });
    await getPool().query(
      `UPDATE type_definition SET metadata = metadata || jsonb_build_object('review_status', $2::text, 'reviewed_by_user_id', $3::text, 'reviewed_at', now()::text, 'review_notes', $4::text)
       WHERE domain = 'consent_scope_text' AND code = $1`,
      [code, body.decision, userId, body.notes.trim()],
    );
    return { scope, locale, review_status: body.decision };
  }
}
