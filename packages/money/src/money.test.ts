import { describe, expect, it } from 'vitest';
import { add, compare, fromMinor, isNegative, mulPercent, sameCurrency, sub, sum, toMinor } from './index';

describe('decimal money', () => {
  it('adds without floating point error', () => {
    expect(add('0.1', '0.2')).toBe('0.30');
    expect(sum(['0.10', '0.20', '0.30'])).toBe('0.60');
    expect(sub('1000.00', '0.01')).toBe('999.99');
  });
  it('round-trips minor units for positive and negative amounts', () => {
    for (const v of ['0.00', '0.05', '12.34', '-0.05', '-12.34', '99999999999999.99']) expect(fromMinor(toMinor(v))).toBe(v);
  });
  it('refuses a value that is not an exact decimal', () => {
    expect(() => toMinor(0.1 + 0.2)).toThrow('invalid_amount');
    expect(() => toMinor('1e3')).toThrow('invalid_amount');
    expect(() => toMinor('12.345')).toThrow('invalid_amount');
    expect(() => toMinor('abc')).toThrow('invalid_amount');
    expect(() => toMinor(Number.NaN)).toThrow('invalid_amount');
  });
  it('applies a percentage and rounds half away from zero', () => {
    expect(mulPercent('1000.00', '15')).toBe('150.00');
    expect(mulPercent('0.10', '15')).toBe('0.02');
    expect(mulPercent('0.30', '15')).toBe('0.05');
    expect(mulPercent('-0.30', '15')).toBe('-0.05');
    expect(mulPercent('199.99', '15.0000')).toBe('30.00');
  });
  it('compares and reports sign', () => {
    expect(compare('10.00', '9.99')).toBe(1);
    expect(compare('1.0', '1.00')).toBe(0);
    expect(isNegative('-0.01')).toBe(true);
    expect(isNegative('0.00')).toBe(false);
  });
  it('matches currency codes case-insensitively', () => {
    expect(sameCurrency('nad', 'NAD')).toBe(true);
    expect(sameCurrency('NAD', 'ZAR')).toBe(false);
  });
});
