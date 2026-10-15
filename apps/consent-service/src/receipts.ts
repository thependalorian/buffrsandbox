import { serviceJson } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createHash, randomUUID } from 'node:crypto';
import PDFDocument from 'pdfkit';
import { scopeTexts } from './scope-texts';

const ORG = PLATFORM_OPERATOR_ORG_ID;
const UPSTREAM_KEYS = process.env.UPSTREAM_KEYS || 'http://127.0.0.1:3050';
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const PURPOSE = 'CONSENT_RECEIPT';
const headers = { 'content-type': 'application/json', 'x-org-id': ORG };

/** JSON with sorted keys, so the same content always produces the same bytes to sign. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

let keyReady = false;
async function ensureKey() {
  if (keyReady) return;
  const r = await serviceJson<{ error?: string }>(`${UPSTREAM_KEYS}/keys/ensure`, { method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE }) });
  if (!r.ok || r.data?.error) throw new Error(`key_management_unavailable:${r.data?.error ?? r.status}`);
  keyReady = true;
}

async function buildBody(consent: Record<string, any>, userId: string, locale: string, receiptId: string) {
  const scopes: string[] = Array.isArray(consent.scopes) ? consent.scopes : [];
  const texts = await scopeTexts(scopes, locale);
  const client = await serviceJson<{ client_id?: string; name?: string }>(`${UPSTREAM_OIDC}/internal/clients/${consent.oauth_client_id}`, { headers });
  return {
    receipt_version: '1',
    receipt_id: receiptId,
    issued_at: new Date().toISOString(),
    consent_id: consent.id,
    language: texts[0]?.locale_served ?? 'en',
    issuer: 'Buffr Sandbox',
    customer: { user_id: userId },
    third_party: { name: client.data?.name ?? 'Unknown third party', client_id: client.data?.client_id ?? null },
    institution_code: consent.institution_code,
    permissions: texts.map((t) => ({ scope: t.scope, title: t.title, description: t.description, risk: t.risk })),
    authentication: { method: consent.sca_method_code, verified_at: consent.sca_verified_at ? new Date(consent.sca_verified_at).toISOString() : null },
    granted_at: consent.authorized_at ? new Date(consent.authorized_at).toISOString() : null,
    expires_at: consent.expires_at ? new Date(consent.expires_at).toISOString() : null,
    how_to_revoke: 'Sign in to the sandbox, open your open banking consents and choose Revoke. Access ends at once.',
    notice: 'This receipt records access granted in a sandbox simulation with synthetic data. It is not a legal instrument.',
  };
}

export async function issueReceipt(consent: Record<string, any>, userId: string, locale: string) {
  await ensureKey();
  const id = randomUUID();
  const body = await buildBody(consent, userId, locale, id);
  const text = canonical(body);
  const signed = await serviceJson<{ signature?: string; key_version?: number; error?: string }>(`${UPSTREAM_KEYS}/sign`, {
    method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE, message_b64: Buffer.from(text).toString('base64'), context: consent.id }),
  });
  if (!signed.data?.signature) throw new Error(`receipt_signing_failed:${signed.data?.error ?? signed.status}`);
  const hash = createHash('sha256').update(text).digest('hex');
  await getPool().query(
    `INSERT INTO consent_receipt_events (id, org_id, consent_id, locale_code, body, content_hash, signature, signing_key_version, issued_by_user_id)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9)`,
    [id, ORG, consent.id, body.language, JSON.stringify(body), hash, signed.data.signature, signed.data.key_version, userId],
  );
  return { receipt_id: id, body, content_hash: hash, signature: signed.data.signature, signing_key_version: signed.data.key_version };
}

export async function latestReceipt(consentId: string) {
  const { rows } = await getPool().query(
    `SELECT id, body, content_hash, signature, signing_key_version, created_at FROM consent_receipt_events WHERE org_id = $1 AND consent_id = $2 ORDER BY created_at DESC LIMIT 1`,
    [ORG, consentId],
  );
  return rows[0] ?? null;
}

/** Recomputes the hash and asks key management to verify the signature, so a receipt altered in storage or in transit is caught. */
export async function verifyReceipt(row: { id: string; body: unknown; content_hash: string; signature: string }, consentId: string) {
  const text = canonical(row.body);
  const hashOk = createHash('sha256').update(text).digest('hex') === row.content_hash;
  const r = await serviceJson<{ valid?: boolean; key_version?: number; error?: string }>(`${UPSTREAM_KEYS}/verify`, {
    method: 'POST', headers, body: JSON.stringify({ purpose_code: PURPOSE, message_b64: Buffer.from(text).toString('base64'), signature: row.signature, context: consentId }),
  });
  return { receipt_id: row.id, hash_matches: hashOk, signature_valid: r.data?.valid === true, valid: hashOk && r.data?.valid === true, signing_key_version: r.data?.key_version ?? null };
}

/** A printable receipt. The signature block lets anyone with access to the sandbox check it against the stored record. */
export function renderPdf(row: { id: string; body: any; content_hash: string; signature: string }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 56, info: { Title: 'Consent receipt', Author: 'Buffr Sandbox' } });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const b = row.body;
    doc.font('Helvetica-Bold').fontSize(20).text('Consent receipt');
    doc.moveDown(0.3).font('Helvetica').fontSize(10).fillColor('#555').text(`Issued ${b.issued_at} by ${b.issuer}`).fillColor('#000');
    doc.moveDown();
    const field = (k: string, v: string) => doc.font('Helvetica-Bold').fontSize(10).text(k, { continued: true }).font('Helvetica').text(` ${v}`);
    field('Third party:', `${b.third_party.name} (${b.third_party.client_id})`);
    field('Bank:', b.institution_code);
    field('Customer reference:', b.customer.user_id);
    field('Approved with:', `${b.authentication.method} at ${b.authentication.verified_at}`);
    field('Granted:', b.granted_at ?? '-');
    field('Access ends:', b.expires_at ?? '-');
    doc.moveDown().font('Helvetica-Bold').fontSize(12).text('What you allowed');
    for (const p of b.permissions) {
      doc.moveDown(0.4).font('Helvetica-Bold').fontSize(10).text(`${p.title}  (${p.risk} risk)`);
      doc.font('Helvetica').text(p.description);
    }
    doc.moveDown().font('Helvetica-Bold').fontSize(12).text('How to stop it');
    doc.font('Helvetica').fontSize(10).text(b.how_to_revoke);
    doc.moveDown().font('Helvetica-Bold').fontSize(10).text('Verification');
    doc.font('Courier').fontSize(8).text(`receipt ${row.id}\nsha256 ${row.content_hash}\nsignature ${row.signature}`);
    doc.moveDown().font('Helvetica-Oblique').fontSize(9).fillColor('#555').text(b.notice);
    doc.end();
  });
}
