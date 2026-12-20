import { describe, expect, it } from 'vitest';
import {
  CODE_ACTIVATED_MODE,
  assertConnectionModeCatalogueConsistency,
  connectionStamp,
  metadataClaimsActivation,
  resolveConnectionMode,
  wouldActivateFromCatalogueAlone,
} from './connection-mode';

describe('connection modes (DEC-32)', () => {
  it('defaults to simulation with a provider stamp', () => {
    const r = resolveConnectionMode(undefined, 'bank-simulator');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stamp).toEqual({
      connection_mode: 'simulation',
      provider: 'bank-simulator',
      real_effect: false,
      simulated: true,
    });
  });

  it('accepts explicit simulation', () => {
    const r = resolveConnectionMode('simulation');
    expect(r.ok).toBe(true);
  });

  it('refuses partner_test and authorised_live fail-closed', () => {
    for (const mode of ['partner_test', 'authorised_live'] as const) {
      const r = resolveConnectionMode(mode);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.error).toBe('connection_mode_unavailable');
      expect(r.detail).toMatch(/not activated/i);
    }
  });

  it('refuses unknown modes', () => {
    const r = resolveConnectionMode('prod');
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error).toBe('connection_mode_unknown');
  });

  it('refuses empty, whitespace and malformed values fail-closed', () => {
    for (const bad of ['', '   ', '\t']) {
      const r = resolveConnectionMode(bad);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.error).toBe('connection_mode_unknown');
    }
  });

  it('never silently routes a live request to simulation', () => {
    const live = resolveConnectionMode('authorised_live', 'fnb-live');
    expect(live.ok).toBe(false);
    const stamp = connectionStamp('bank-simulator');
    expect(stamp.connection_mode).toBe('simulation');
    expect(stamp.provider).toBe('bank-simulator');
  });

  it('refuses partner_test and authorised_live even when catalogue metadata claims active', () => {
    const lying = { active: true, mode_activation: true };
    expect(metadataClaimsActivation(lying)).toBe(true);
    for (const mode of ['partner_test', 'authorised_live'] as const) {
      expect(wouldActivateFromCatalogueAlone(mode, lying)).toBe(false);
      const r = resolveConnectionMode(mode);
      expect(r.ok).toBe(false);
    }
    expect(wouldActivateFromCatalogueAlone('simulation', { active: false })).toBe(true);
  });

  it('catalogue consistency accepts 0224/0225 shape and rejects partner activation claim', () => {
    const ok = assertConnectionModeCatalogueConsistency([
      { code: 'simulation', active: true, metadata: { active: true, mode_activation: true } },
      { code: 'partner_test', active: true, metadata: { active: false, mode_activation: false } },
      { code: 'authorised_live', active: true, metadata: { active: false, mode_activation: false } },
    ]);
    expect(ok.ok).toBe(true);

    const bad = assertConnectionModeCatalogueConsistency([
      { code: 'simulation', active: true, metadata: { active: true } },
      { code: 'partner_test', active: true, metadata: { active: true } },
      { code: 'authorised_live', active: true, metadata: { active: false } },
    ]);
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(bad.errors.some((e) => /partner_test/.test(e))).toBe(true);
  });

  it('inconsistent metadata (mode_activation false beats legacy active true for claim helper when mode_activation set)', () => {
    expect(metadataClaimsActivation({ active: true, mode_activation: false })).toBe(false);
    expect(metadataClaimsActivation(null)).toBe(false);
    expect(metadataClaimsActivation({ active: true })).toBe(true);
  });

  it('CODE_ACTIVATED_MODE is simulation only', () => {
    expect(CODE_ACTIVATED_MODE).toBe('simulation');
  });
});
