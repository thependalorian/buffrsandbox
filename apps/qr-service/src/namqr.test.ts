import { describe, expect, it } from 'vitest';
import { buildPayeePresented, checkConformance, compareToStored, crc16, expiryOf, parseTlv, tlv } from './namqr';

const base = { currencyNumeric: '516', payeeName: 'Shoprite Windhoek', payeeCity: 'Windhoek', systemId: 'na.com.namclear.nrtc', payeePspId: 'BANKWHK', payeeIdentifier: '264811234567', tokenVaultId: '40012345' };

describe('NAMQR payload', () => {
  it('computes CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('builds a conformant static payee presented code', () => {
    const p = buildPayeePresented(base);
    expect(checkConformance(p)).toEqual([]);
    expect(parseTlv(p)?.find((o) => o.tag === '01')?.value).toBe('11');
  });

  it('builds a conformant dynamic code with an amount and an expiry', () => {
    const p = buildPayeePresented({ ...base, amount: '99.34', expiresAt: new Date('2026-10-16T10:00:00Z') });
    expect(checkConformance(p)).toEqual([]);
    expect(parseTlv(p)?.find((o) => o.tag === '01')?.value).toBe('12');
    expect(p.length).toBeLessThanOrEqual(512);
  });

  it('reports each missing or malformed mandatory tag', () => {
    const noVault = buildPayeePresented(base).replace(/6508\d{8}/, '');
    const codes = checkConformance(noVault).map((f) => f.code);
    expect(codes).toContain('TOKEN_VAULT_ID');
    expect(codes).toContain('CRC_MISMATCH');
    expect(checkConformance('garbage').map((f) => f.code)).toContain('MALFORMED_TLV');
    const badAmount = buildPayeePresented({ ...base, amount: '98,73' });
    expect(checkConformance(badAmount).map((f) => f.code)).toContain('AMOUNT');
    const zero = buildPayeePresented({ ...base, amount: '0' });
    expect(checkConformance(zero).map((f) => f.code)).toContain('AMOUNT');
  });

  it('refuses a value longer than 99 characters', () => {
    expect(() => tlv('62', 'x'.repeat(100))).toThrow();
  });

  it('compares a scanned code to the stored one tag by tag and reads the expiry', () => {
    const stored = buildPayeePresented({ ...base, amount: '10.00', expiresAt: new Date('2026-10-16T10:00:00Z') });
    expect(compareToStored(stored, stored)).toEqual([]);
    const tampered = buildPayeePresented({ ...base, amount: '99.00', expiresAt: new Date('2026-10-16T10:00:00Z') });
    expect(compareToStored(tampered, stored)).toEqual(['54', '63']);
    expect(expiryOf(stored)?.toISOString()).toBe('2026-10-16T10:00:00.000Z');
    expect(expiryOf(buildPayeePresented(base))).toBeNull();
  });
});
