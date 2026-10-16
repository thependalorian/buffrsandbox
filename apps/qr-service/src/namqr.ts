/**
 * NAMQR code payload encoding, parsing and conformance checks, per the Namibia QR Code Standards v5.0 (BoN, 9 May 2025),
 * section 4 tag table. Pure functions: no database, no network. The Token Vault and the Annex I signature are separate concerns.
 */

const NAMQR_MAX_PAYLOAD = 512;

export type Tlv = { tag: string; value: string };

export function tlv(tag: string, value: string): string {
  if (value.length < 1 || value.length > 99) throw new Error(`tag_${tag}_length_out_of_range`);
  return `${tag}${String(value.length).padStart(2, '0')}${value}`;
}

/** CRC-16/CCITT-FALSE: polynomial 0x1021, initial value 0xFFFF, over every object including the tag and length of the CRC itself (tag 63). */
export function crc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Splits a payload into its top-level objects. Returns null when a length runs past the end or a tag or length is not two digits. */
export function parseTlv(payload: string): Tlv[] | null {
  const out: Tlv[] = [];
  let i = 0;
  while (i < payload.length) {
    const tag = payload.slice(i, i + 2);
    const len = payload.slice(i + 2, i + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(len)) return null;
    const n = Number(len);
    if (n < 1 || i + 4 + n > payload.length) return null;
    out.push({ tag, value: payload.slice(i + 4, i + 4 + n) });
    i += 4 + n;
  }
  return out;
}

export type PayloadParams = {
  amount?: string;
  currencyNumeric: string;
  payeeName: string;
  payeeCity: string;
  /** Reverse-domain id of the payment system that defines the payee template, for example na.com.namclear.nrtc. */
  systemId: string;
  payeePspId: string;
  payeeIdentifier: string;
  /** Token Vault Unique Identifier (NamClear proposes its NREF). */
  tokenVaultId: string;
  expiresAt?: Date;
};

/** Builds a payee presented NAMQR for an existing payment system: tags 00, 01, 17, 52 ('0000'), 53, 54, 58, 59, 60, 65, 80, 82 (dynamic) and 63. */
export function buildPayeePresented(p: PayloadParams): string {
  const dynamic = Boolean(p.amount);
  const payee = tlv('00', p.systemId) + tlv('01', p.payeePspId) + tlv('02', p.payeeIdentifier);
  let s = tlv('00', '01') + tlv('01', dynamic ? '12' : '11') + tlv('17', payee) + tlv('52', '0000');
  s += tlv('53', p.currencyNumeric);
  if (p.amount) s += tlv('54', p.amount);
  s += tlv('58', 'NA') + tlv('59', p.payeeName.slice(0, 25)) + tlv('60', p.payeeCity.slice(0, 15)) + tlv('65', p.tokenVaultId);
  s += tlv('80', tlv('00', p.systemId) + tlv('01', dynamic ? '15' : '01'));
  if (dynamic && p.expiresAt) s += tlv('82', tlv('00', p.systemId) + tlv('02', p.expiresAt.toISOString()));
  const withCrc = s + '6304';
  return withCrc + crc16(withCrc);
}

export type Finding = { code: string; detail: string };

/** Checks a payload against the mandatory tags and formats of section 4. An empty list means conformant. */
export function checkConformance(payload: string): Finding[] {
  const f: Finding[] = [];
  const add = (code: string, detail: string) => f.push({ code, detail });
  if (payload.length > NAMQR_MAX_PAYLOAD) add('PAYLOAD_TOO_LONG', `${payload.length} characters, limit ${NAMQR_MAX_PAYLOAD}`);
  const objs = parseTlv(payload);
  if (!objs) return [...f, { code: 'MALFORMED_TLV', detail: 'a tag or length is not two digits, or a length runs past the end' }];
  const get = (t: string) => objs.find((o) => o.tag === t)?.value;
  if (objs[0]?.tag !== '00' || objs[0].value !== '01') add('PAYLOAD_FORMAT_INDICATOR', 'tag 00 must be first with value 01');
  const last = objs[objs.length - 1];
  if (last?.tag !== '63' || !/^[0-9A-F]{4}$/.test(last.value)) add('CRC_POSITION', 'tag 63 must be last with four hexadecimal characters');
  else if (crc16(payload.slice(0, payload.length - 4)) !== last.value) add('CRC_MISMATCH', `expected ${crc16(payload.slice(0, payload.length - 4))}`);
  const init = get('01');
  if (!init || !['11', '12', '13', '14'].includes(init)) add('POINT_OF_INITIATION', 'tag 01 must be 11, 12, 13 or 14');
  const dynamic = init === '12' || init === '14';
  if (!objs.some((o) => Number(o.tag) >= 2 && Number(o.tag) <= 51)) add('PAYEE_ACCOUNT_INFORMATION', 'at least one tag from 02 to 51 is required');
  const mcc = get('52');
  if (!mcc || !/^\d{4}$/.test(mcc)) add('MERCHANT_CATEGORY_CODE', 'tag 52 must be four digits');
  const cur = get('53');
  if (dynamic && !cur) add('CURRENCY', 'tag 53 is required for dynamic codes');
  if (cur && !/^\d{3}$/.test(cur)) add('CURRENCY', 'tag 53 must be three digits');
  const amt = get('54');
  if (dynamic && !amt) add('AMOUNT', 'tag 54 is required for dynamic codes');
  if (amt && (amt.length > 13 || !/^\d+\.?\d{0,2}$/.test(amt) || Number(amt) === 0)) add('AMOUNT', 'tag 54 must be digits with an optional point and at most two decimals, not zero, at most 13 characters');
  const cc = get('58');
  if (!cc || !/^[A-Z0-9]{2}$/i.test(cc)) add('COUNTRY_CODE', 'tag 58 must be two characters');
  const name = get('59');
  if (!name || name.length > 25) add('PAYEE_NAME', 'tag 59 is required, at most 25 characters');
  const city = get('60');
  if (!city || city.length > 15) add('PAYEE_CITY', 'tag 60 is required, at most 15 characters');
  const vault = get('65');
  if (!vault || !/^\d+$/.test(vault)) add('TOKEN_VAULT_ID', 'tag 65 is required and numeric');
  const t80 = get('80');
  const sub80 = t80 ? parseTlv(t80) : null;
  if (!sub80 || !sub80.some((o) => o.tag === '00') || !sub80.some((o) => o.tag === '01' && /^\d{2}$/.test(o.value))) add('INITIATION_MODE', 'tag 80 needs sub-tag 00 (reverse domain) and sub-tag 01 (two-digit initiation mode)');
  return f;
}

/** The Token Vault check: every parameter scanned must equal the one stored at generation. Returns the tags that differ or are missing; an empty list means valid. */
export function compareToStored(scanned: string, stored: string): string[] {
  const a = parseTlv(scanned);
  const b = parseTlv(stored);
  if (!a || !b) return ['MALFORMED'];
  const map = (o: Tlv[]) => new Map(o.map((x) => [x.tag, x.value]));
  const sa = map(a);
  const sb = map(b);
  const differing: string[] = [];
  for (const tag of new Set([...sa.keys(), ...sb.keys()])) if (sa.get(tag) !== sb.get(tag)) differing.push(tag);
  return differing.sort();
}

/** Expiry from tag 82 (sub-tag 02), when present. */
export function expiryOf(payload: string): Date | null {
  const t82 = parseTlv(payload)?.find((o) => o.tag === '82')?.value;
  const iso = t82 ? parseTlv(t82)?.find((o) => o.tag === '02')?.value : undefined;
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}
