import { generateKeyPairSync, sign as cryptoSign, verify as cryptoVerify } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildNamqr, checkConformance, compareToStored, crc16, expiryOf, initiationMode, keyLookupOf, parseTlv, signedPart, tlv, type NamqrParams } from './namqr';

const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const signer = (d: string) => cryptoSign('sha256', Buffer.from(d), { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64');
const base: NamqrParams = { presentment: 'PAYEE', rail: 'EXISTING', name: 'Shoprite Windhoek', city: 'Windhoek', currencyNumeric: '516', systemId: 'na.com.namclear.nrtc', pspId: 'BANKWHK', identifier: '264811234567', tokenVaultId: '40012345' };
const ipp: NamqrParams = { ...base, rail: 'IPP', pspId: undefined, identifier: undefined, ippAlias: 'shoprite@bankwhk', orgId: '159991', merchantId: 'M100' };
const codes = (p: string) => checkConformance(p).map((f) => f.code);
const get = (p: string, t: string) => parseTlv(p)?.find((o) => o.tag === t)?.value;

describe('encoding', () => {
  it('computes CRC-16/CCITT-FALSE and refuses an over-long value', () => {
    expect(crc16('123456789')).toBe('29B1');
    expect(() => tlv('62', 'x'.repeat(100))).toThrow();
  });

  it('builds conformant static and dynamic payee presented codes on the existing rails', () => {
    const s = buildNamqr(base);
    expect(codes(s)).toEqual([]);
    expect(get(s, '01')).toBe('11');
    const d = buildNamqr({ ...base, amount: '99.34', expiresAt: new Date('2026-10-16T10:00:00Z'), createdAt: new Date('2026-10-16T09:45:00Z') });
    expect(codes(d)).toEqual([]);
    expect(get(d, '01')).toBe('12');
    expect(expiryOf(d)?.toISOString()).toBe('2026-10-16T10:00:00.000Z');
    expect(d.length).toBeLessThanOrEqual(512);
  });

  it('builds payee presented codes on the instant payment solution, with a transaction reference', () => {
    const p = buildNamqr({ ...ipp, amount: '10.00', transactionRef: 'ORDER-77', mcc: '5411', invoice: { date: '2026-10-16T09:00:00Z', name: 'Order 77' } });
    expect(codes(p)).toEqual([]);
    expect(get(p, '26')).toContain('shoprite@bankwhk');
    expect(get(p, '27')).toContain('ORDER-77');
    expect(keyLookupOf(p)).toEqual({ orgRef: '159991', alias: 'shoprite@bankwhk', mcc: '5411' });
  });

  it('builds payer presented request to pay codes (13 and 14) with MCC 0000', () => {
    const staticPayer = buildNamqr({ ...base, presentment: 'PAYER', identifier: '264819999999' });
    expect(codes(staticPayer)).toEqual([]);
    expect(get(staticPayer, '01')).toBe('13');
    expect(get(staticPayer, '28')).toBeDefined();
    expect(get(staticPayer, '53')).toBeUndefined();
    const dyn = buildNamqr({ ...ipp, presentment: 'PAYER', amount: '55.00', expiresAt: new Date(Date.now() + 60_000) });
    expect(codes(dyn)).toEqual([]);
    expect(get(dyn, '01')).toBe('14');
    expect(get(dyn, '29')).toBeDefined();
    expect(codes(buildNamqr({ ...base, presentment: 'PAYER', mcc: '5411', identifier: '1' }))).toContain('MERCHANT_CATEGORY_CODE');
  });

  it('chooses the initiation mode from the parameters', () => {
    expect(initiationMode({})).toBe('01');
    expect(initiationMode({ signer })).toBe('02');
    expect(initiationMode({ amount: '1.00' })).toBe('15');
    expect(initiationMode({ amount: '1.00', signer })).toBe('16');
    expect(initiationMode({ atm: true })).toBe('18');
    expect(initiationMode({ online: true })).toBe('19');
    expect(initiationMode({ online: true, amount: '1.00', signer })).toBe('23');
    expect(initiationMode({ mandate: {} as never })).toBe('13');
    expect(initiationMode({ mandate: {} as never, amount: '1.00' })).toBe('17');
  });

  it('builds an ATM code, a tip and convenience fee, additional data and a language template', () => {
    const p = buildNamqr({ ...ipp, amount: '500.00', atm: true, mcc: '6013', tip: { kind: 'FIXED', value: '5.00' }, additional: { '01': 'BILL1', '08': 'Cash withdrawal', '11': '811' }, language: { code: 'af', name: 'Winkel' } });
    expect(codes(p)).toEqual([]);
    expect(parseTlv(get(p, '80')!)?.find((o) => o.tag === '01')?.value).toBe('18');
    expect(get(p, '55')).toBe('02');
    expect(get(p, '56')).toBe('5.00');
  });

  it('builds mandate and split codes and rejects bad mandate fields', () => {
    const m = buildNamqr({ ...ipp, signer, mandate: { name: 'Gym', start: '01112026', end: '31102027', amountRule: 'MAX', recurrence: 'MONTHLY', revocable: 'Y', umn: 'UMN-1' }, split: 'DISCNT:10|CSHPCT:5%|' });
    expect(codes(m)).toEqual([]);
    expect(parseTlv(get(m, '80')!)?.find((o) => o.tag === '01')?.value).toBe('13');
    expect(codes(buildNamqr({ ...ipp, mandate: { start: '99992026', end: '31102027', recurrence: 'SOMETIMES' } }))).toContain('MANDATE');
    expect(codes(buildNamqr({ ...ipp, split: 'FREE:10' }))).toContain('SPLIT');
  });
});

describe('signature (Annexure I)', () => {
  it('signs everything before tag 66, keeps the CRC last, and verifies', () => {
    const p = buildNamqr({ ...ipp, amount: '10.00', signer });
    expect(codes(p)).toEqual([]);
    expect(parseTlv(p)!.at(-1)!.tag).toBe('63');
    const sp = signedPart(p)!;
    expect(sp.signature.length).toBeLessThanOrEqual(99);
    expect(cryptoVerify('sha256', Buffer.from(sp.data), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(sp.signature, 'base64'))).toBe(true);
    const tampered = p.replace('10.00', '99.00');
    const tp = signedPart(tampered)!;
    expect(cryptoVerify('sha256', Buffer.from(tp.data), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(tp.signature, 'base64'))).toBe(false);
  });

  it('requires tag 66 in a secure mode', () => {
    const p = buildNamqr({ ...ipp, signer });
    const o = parseTlv(p)!.find((x) => x.tag === '66')!;
    const withoutSig = p.slice(0, o.start) + '6304';
    expect(codes(withoutSig + crc16(withoutSig))).toContain('SIGNATURE_REQUIRED');
  });
});

describe('conformance and the Token Vault comparison', () => {
  it('reports each missing or malformed mandatory tag', () => {
    expect(codes(buildNamqr(base).replace(/6508\d{8}/, ''))).toEqual(expect.arrayContaining(['TOKEN_VAULT_ID', 'CRC_MISMATCH']));
    expect(codes('garbage')).toContain('MALFORMED_TLV');
    expect(codes(buildNamqr({ ...base, amount: '98,73' }))).toContain('AMOUNT');
    expect(codes(buildNamqr({ ...base, amount: '0' }))).toContain('AMOUNT');
    expect(codes(buildNamqr({ ...ipp, ippAlias: 'noatsign' }))).toContain('IPP_ALIAS');
  });

  it('compares a scanned code to the stored one tag by tag', () => {
    const stored = buildNamqr({ ...base, amount: '10.00' });
    expect(compareToStored(stored, stored)).toEqual([]);
    expect(compareToStored(buildNamqr({ ...base, amount: '99.00' }), stored)).toEqual(expect.arrayContaining(['54', '63']));
  });
});
