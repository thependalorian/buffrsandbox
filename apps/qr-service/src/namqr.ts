/**
 * NAMQR code payload encoding, parsing, signing and conformance checks, per the Namibia QR Code Standards v5.0 (BoN, 9 May 2025),
 * section 4 tag table and Annexure I (signed QR). Pure functions: no database, no network.
 */

const MAX_PAYLOAD = 512;
const MODES = new Set(['01', '02', '13', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24']);
/** Initiation modes (tag 80, sub-tag 01) that require a signature in tag 66. */
const SECURE_MODES = new Set(['02', '13', '16', '17', '20', '21', '23', '24']);
const RECURRENCE = new Set(['ONETIME', 'DAILY', 'WEEKLY', 'FORTNIGHTLY', 'MONTHLY', 'BIMONTHLY', 'QUARTERLY', 'HALFYEARLY', 'YEARLY', 'ASPRESENTED']);

export type Tlv = { tag: string; value: string; start: number };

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
    out.push({ tag, value: payload.slice(i + 4, i + 4 + n), start: i });
    i += 4 + n;
  }
  return out;
}

const sub = (value: string | undefined, tag: string) => (value ? parseTlv(value)?.find((o) => o.tag === tag)?.value : undefined);

export type Mandate = {
  name?: string;
  start: string; // ddmmyyyy
  end: string; // ddmmyyyy
  amountRule?: 'MAX' | 'EXACT';
  recurrence: string;
  revocable?: 'Y' | 'N';
  shareToPayee?: 'Y' | 'N';
  block?: 'Y' | 'N';
  umn?: string;
};

export type NamqrParams = {
  /** Who shows the code: the payee (tags 01 = 11 or 12) or the payer, for request to pay (13 or 14). */
  presentment: 'PAYEE' | 'PAYER';
  /** Existing payment systems use the payee template 17 or payer template 28; the instant payment solution uses the full form alias in 26 or 29. */
  rail: 'EXISTING' | 'IPP';
  amount?: string;
  currencyNumeric?: string;
  name: string;
  city: string;
  postalCode?: string;
  /** Merchant presented codes carry the merchant category code from the acquirer; payee and payer presented codes carry 0000. */
  mcc?: string;
  /** Reverse-domain id of the payment system operator, for example na.com.namclear.nrtc. */
  systemId: string;
  pspId?: string;
  identifier?: string;
  ippAlias?: string;
  /** IPP only: org id, merchant id, minimum amount (tag 26 sub-tags 02 to 04). */
  orgId?: string;
  merchantId?: string;
  minimumAmount?: string;
  /** IPP dynamic: transaction reference (tag 27 sub-tag 01), reference URL and category. */
  transactionRef?: string;
  tokenVaultId: string;
  atm?: boolean;
  online?: boolean;
  purpose?: string;
  tip?: { kind: 'PROMPT' } | { kind: 'FIXED'; value: string } | { kind: 'PERCENT'; value: string };
  /** Tag 62 sub-tags 01 to 11 by two-digit key, for example { '01': 'INV-100', '08': 'Groceries' }. */
  additional?: Record<string, string>;
  invoice?: { date: string; name: string };
  language?: { code: string; name: string; city?: string };
  expiresAt?: Date;
  createdAt?: Date;
  txnId?: string;
  txnType?: string;
  mandate?: Mandate;
  /** Tag 84 split string, for example DISCNT:10|CSHBCK:5|. */
  split?: string;
  /** Signs everything before tag 66 and returns base64; when present the code is a secure one and carries tag 66. */
  signer?: (data: string) => string;
};

/** The initiation mode (tag 80, sub-tag 01) for the parameters. */
export function initiationMode(p: Pick<NamqrParams, 'atm' | 'online' | 'mandate' | 'amount' | 'signer'>): string {
  if (p.atm) return '18';
  const dynamic = Boolean(p.amount);
  const secure = Boolean(p.signer);
  if (p.mandate) return p.online ? (dynamic ? '24' : '21') : dynamic ? '17' : '13';
  if (p.online) return dynamic ? (secure ? '23' : '22') : secure ? '20' : '19';
  return dynamic ? (secure ? '16' : '15') : secure ? '02' : '01';
}

/** Builds a NAMQR from the parameters, with the mandatory tags for the presentment and rail, the signature when a signer is given, and the CRC last. */
export function buildNamqr(p: NamqrParams): string {
  const dynamic = Boolean(p.amount);
  const payer = p.presentment === 'PAYER';
  let s = tlv('00', '01') + tlv('01', payer ? (dynamic ? '14' : '13') : dynamic ? '12' : '11');
  if (p.rail === 'EXISTING') {
    if (!p.pspId || !p.identifier) throw new Error('existing_rail_needs_psp_id_and_identifier');
    s += tlv(payer ? '28' : '17', tlv('00', p.systemId) + tlv('01', p.pspId) + tlv('02', p.identifier));
  } else {
    if (!p.ippAlias) throw new Error('ipp_needs_alias');
    let t = tlv('00', p.systemId) + tlv('01', p.ippAlias);
    if (!payer) {
      if (p.orgId) t += tlv('02', p.orgId);
      if (p.merchantId) t += tlv('03', p.merchantId);
      if (p.minimumAmount) t += tlv('04', p.minimumAmount);
    }
    s += tlv(payer ? '29' : '26', t);
    if (!payer && dynamic && p.transactionRef) s += tlv('27', tlv('00', p.systemId) + tlv('01', p.transactionRef));
  }
  s += tlv('52', p.mcc ?? '0000');
  if (p.currencyNumeric && !(payer && !dynamic)) s += tlv('53', p.currencyNumeric);
  if (p.amount) s += tlv('54', p.amount);
  if (p.tip && !(payer && !dynamic)) {
    if (p.tip.kind === 'PROMPT') s += tlv('55', '01');
    else if (p.tip.kind === 'FIXED') s += tlv('55', '02') + tlv('56', p.tip.value);
    else s += tlv('55', '03') + tlv('57', p.tip.value);
  }
  s += tlv('58', 'NA') + tlv('59', p.name.slice(0, 25)) + tlv('60', p.city.slice(0, 15));
  if (p.postalCode) s += tlv('61', p.postalCode.slice(0, 10));
  if (p.additional && Object.keys(p.additional).length && !(payer && !dynamic)) {
    const body = Object.entries(p.additional).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => tlv(k, v.slice(0, 25))).join('');
    s += tlv('62', body);
  }
  if (p.language) s += tlv('64', tlv('00', p.language.code) + tlv('01', p.language.name.slice(0, 25)) + (p.language.city ? tlv('02', p.language.city.slice(0, 15)) : ''));
  s += tlv('65', p.tokenVaultId);
  let t80 = tlv('00', p.systemId) + tlv('01', initiationMode(p));
  if (p.purpose) t80 += tlv('02', p.purpose);
  s += tlv('80', t80);
  if (p.invoice && !payer) s += tlv('81', tlv('00', p.systemId) + tlv('01', p.invoice.date) + tlv('02', p.invoice.name.slice(0, 25)));
  let t82 = tlv('00', p.systemId);
  if (p.txnId) t82 += tlv('01', p.txnId.slice(0, 35));
  if (p.expiresAt) t82 += tlv('02', p.expiresAt.toISOString());
  if (p.createdAt) t82 += tlv('03', p.createdAt.toISOString());
  if (p.txnType) t82 += tlv('05', p.txnType);
  if (t82.length > tlv('00', p.systemId).length) s += tlv('82', t82);
  if (p.mandate) {
    const m = p.mandate;
    let t = tlv('00', p.systemId);
    if (m.name) t += tlv('01', m.name.slice(0, 25));
    t += tlv('03', m.start) + tlv('04', m.end);
    if (m.amountRule) t += tlv('05', m.amountRule);
    t += tlv('06', m.recurrence);
    if (m.revocable) t += tlv('09', m.revocable);
    if (m.shareToPayee) t += tlv('10', m.shareToPayee);
    if (m.block) t += tlv('11', m.block);
    if (m.umn) t += tlv('12', m.umn);
    s += tlv('83', t);
  }
  if (p.split) s += tlv('84', tlv('00', p.systemId) + tlv('01', p.split));
  if (p.signer) s += tlv('66', p.signer(s));
  const withCrc = s + '6304';
  return withCrc + crc16(withCrc);
}

/** The text a signature covers: every object before tag 66. Null when the payload has no tag 66. */
export function signedPart(payload: string): { data: string; signature: string } | null {
  const o = parseTlv(payload)?.find((x) => x.tag === '66');
  return o ? { data: payload.slice(0, o.start), signature: o.value } : null;
}

export type Finding = { code: string; detail: string };

const validDdmmyyyy = (v: string) => {
  if (!/^\d{8}$/.test(v)) return false;
  const d = Number(v.slice(0, 2));
  const m = Number(v.slice(2, 4));
  return d >= 1 && d <= 31 && m >= 1 && m <= 12;
};

/** Checks a payload against the mandatory tags, formats and conditional rules of section 4. An empty list means conformant. */
export function checkConformance(payload: string): Finding[] {
  const f: Finding[] = [];
  const add = (code: string, detail: string) => f.push({ code, detail });
  if (payload.length > MAX_PAYLOAD) add('PAYLOAD_TOO_LONG', `${payload.length} characters, limit ${MAX_PAYLOAD}`);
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
  const payer = init === '13' || init === '14';
  if (!objs.some((o) => Number(o.tag) >= 2 && Number(o.tag) <= 51)) add('PAYEE_ACCOUNT_INFORMATION', 'at least one tag from 02 to 51 is required');
  if (payer && !get('28') && !get('29')) add('PAYER_TEMPLATE', 'a payer presented code needs tag 28 or 29');
  for (const t of ['17', '26', '28', '29']) {
    const v = get(t);
    if (!v) continue;
    const alias = sub(v, '01');
    if (!sub(v, '00')) add('TEMPLATE_ID', `tag ${t} needs sub-tag 00`);
    if (!alias) add('TEMPLATE_ALIAS', `tag ${t} needs sub-tag 01`);
    if ((t === '26' || t === '29') && alias && (!alias.includes('@') || alias.length > 50)) add('IPP_ALIAS', `tag ${t} sub-tag 01 must contain @ and be at most 50 characters`);
  }
  const mcc = get('52');
  if (!mcc || !/^\d{4}$/.test(mcc)) add('MERCHANT_CATEGORY_CODE', 'tag 52 must be four digits');
  if (payer && mcc && mcc !== '0000') add('MERCHANT_CATEGORY_CODE', 'a payer presented code carries 0000');
  const cur = get('53');
  if ((dynamic) && !cur) add('CURRENCY', 'tag 53 is required for dynamic codes');
  if (cur && !/^\d{3}$/.test(cur)) add('CURRENCY', 'tag 53 must be three digits');
  const amt = get('54');
  if (dynamic && !amt) add('AMOUNT', 'tag 54 is required for dynamic codes');
  if (amt && (amt.length > 13 || !/^\d+\.?\d{0,2}$/.test(amt) || Number(amt) === 0)) add('AMOUNT', 'tag 54 must be digits with an optional point and at most two decimals, not zero, at most 13 characters');
  const tip = get('55');
  if (tip && !['01', '02', '03'].includes(tip)) add('TIP_INDICATOR', 'tag 55 must be 01, 02 or 03');
  if (tip === '02' && !get('56')) add('CONVENIENCE_FEE', 'tag 55 = 02 requires tag 56');
  if (tip === '03') {
    const pct = get('57');
    if (!pct || Number(pct) < 0.01 || Number(pct) > 99.99) add('CONVENIENCE_FEE', 'tag 55 = 03 requires tag 57 between 00.01 and 99.99');
  }
  if (get('56') && tip !== '02') add('CONVENIENCE_FEE', 'tag 56 is only valid with tag 55 = 02');
  if (get('57') && tip !== '03') add('CONVENIENCE_FEE', 'tag 57 is only valid with tag 55 = 03');
  const cc = get('58');
  if (!cc || !/^[A-Z0-9]{2}$/i.test(cc)) add('COUNTRY_CODE', 'tag 58 must be two characters');
  const name = get('59');
  if (!name || name.length > 25) add('PAYEE_NAME', 'tag 59 is required, at most 25 characters');
  const city = get('60');
  if (!city || city.length > 15) add('PAYEE_CITY', 'tag 60 is required, at most 15 characters');
  const pc = get('61');
  if (pc && pc.length > 10) add('POSTAL_CODE', 'tag 61 is at most 10 characters');
  const t62 = get('62');
  if (t62) {
    const subs = parseTlv(t62);
    if (!subs) add('ADDITIONAL_DATA', 'tag 62 is malformed');
    else for (const o of subs) {
      if (Number(o.tag) < 1 || Number(o.tag) > 11) continue;
      if (o.tag === '09' ? !/^[AME]{1,3}$/.test(o.value) : o.tag === '11' ? !/^[0-9]{1}[0-3][0-3]$/.test(o.value) : o.value.length > 25) add('ADDITIONAL_DATA', `tag 62 sub-tag ${o.tag} is out of range`);
    }
  }
  const t64 = get('64');
  if (t64 && (!sub(t64, '00') || !sub(t64, '01'))) add('LANGUAGE_TEMPLATE', 'tag 64 needs sub-tags 00 and 01');
  const vault = get('65');
  if (!vault || !/^\d+$/.test(vault)) add('TOKEN_VAULT_ID', 'tag 65 is required and numeric');
  const t80 = get('80');
  const mode = sub(t80, '01');
  if (!sub(t80, '00') || !mode || !MODES.has(mode)) add('INITIATION_MODE', 'tag 80 needs sub-tag 00 (reverse domain) and sub-tag 01 (a defined initiation mode, 01, 02, 13 or 15 to 24)');
  if (mode && SECURE_MODES.has(mode) && !get('66')) add('SIGNATURE_REQUIRED', `initiation mode ${mode} is a secure mode and needs tag 66`);
  if (get('66') && get('66')!.length > 99) add('SIGNATURE', 'tag 66 is at most 99 characters');
  const t81 = get('81');
  if (t81 && (!sub(t81, '00') || !sub(t81, '01') || !sub(t81, '02'))) add('INVOICE', 'tag 81 needs sub-tags 00, 01 and 02');
  const t82 = get('82');
  if (t82) {
    const exp = sub(t82, '02');
    if (exp && Number.isNaN(new Date(exp).getTime())) add('EXPIRY', 'tag 82 sub-tag 02 is not a date and time');
    const tt = sub(t82, '05');
    if (tt && !['PAY', 'COLLECT', 'CREATE', 'UPDATE', 'REVOKE', 'PAUSE', 'UNPAUSE'].includes(tt)) add('TRANSACTION_TYPE', 'tag 82 sub-tag 05 is not a defined transaction type');
  }
  const t83 = get('83');
  if (t83) {
    const s = sub(t83, '03');
    const e = sub(t83, '04');
    const rec = sub(t83, '06');
    if (!s || !validDdmmyyyy(s) || !e || !validDdmmyyyy(e)) add('MANDATE', 'tag 83 sub-tags 03 and 04 must be dates as ddmmyyyy');
    if (!rec || !RECURRENCE.has(rec)) add('MANDATE', 'tag 83 sub-tag 06 is not a defined recurrence');
    const rule = sub(t83, '05');
    if (rule && !['MAX', 'EXACT'].includes(rule)) add('MANDATE', 'tag 83 sub-tag 05 must be MAX or EXACT');
    for (const k of ['09', '10', '11']) {
      const v = sub(t83, k);
      if (v && !['Y', 'N'].includes(v)) add('MANDATE', `tag 83 sub-tag ${k} must be Y or N`);
    }
  }
  const t84 = get('84');
  if (t84) {
    const body = sub(t84, '01');
    if (!body || !/^((DISCNT|DISPCT|CSHBCK|CSHPCT|FX|MKUP):\d+(\.\d{1,2})?%?\|?)+$/.test(body)) add('SPLIT', 'tag 84 sub-tag 01 must be KEY:value pairs from DISCNT, DISPCT, CSHBCK, CSHPCT, FX, MKUP');
  }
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
  const iso = sub(parseTlv(payload)?.find((o) => o.tag === '82')?.value, '02');
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

/** What the signature check needs to find the key (Annexure I): org id and alias from tag 26 or 29, the merchant category code, and the sub-tag 03 merchant id. */
export function keyLookupOf(payload: string): { orgRef: string | null; alias: string | null; mcc: string | null } {
  const objs = parseTlv(payload) ?? [];
  const get = (t: string) => objs.find((o) => o.tag === t)?.value;
  const t = get('26') ?? get('29');
  return { orgRef: sub(t, '02') ?? null, alias: sub(t, '01') ?? null, mcc: get('52') ?? null };
}
