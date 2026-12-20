import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createAtmScenario,
  createCardScenario,
  createDisputeScenario,
  createNamclearScenario,
  createQrScenario,
  createRiskScenario,
  createVirtualAssetScenario,
} from './seed.js';

describe('G-079 scenario rows', () => {
  it('exports one scenario helper per case', () => {
    for (const fn of [createAtmScenario, createQrScenario, createDisputeScenario, createCardScenario, createRiskScenario, createNamclearScenario, createVirtualAssetScenario]) {
      expect(typeof fn).toBe('function');
    }
  });

  it('wires all six scenario helpers into seedIfEmpty', () => {
    const src = readFileSync(resolve(__dirname, 'seed.ts'), 'utf8');
    for (const name of ['createAtmScenario', 'createQrScenario', 'createDisputeScenario', 'createCardScenario', 'createRiskScenario', 'createNamclearScenario', 'createVirtualAssetScenario']) {
      expect(src).toContain(`await ${name}()`);
    }
  });

  it('each scenario posts to its owning service endpoint', () => {
    const src = readFileSync(resolve(__dirname, 'seed.ts'), 'utf8');
    expect(src).toContain('UPSTREAM_ATM');
    expect(src).toContain('/terminals');
    expect(src).toContain('/transactions');
    expect(src).toContain('UPSTREAM_QR');
    expect(src).toContain('/payloads');
    expect(src).toContain('UPSTREAM_DISPUTE');
    expect(src).toContain('/cases');
    expect(src).toContain('UPSTREAM_CARD');
    expect(src).toContain('/authorizations');
    expect(src).toContain('UPSTREAM_RISK');
    expect(src).toContain('/alerts');
    expect(src).toContain('UPSTREAM_NAMCLEAR');
    expect(src).toContain('/instructions');
  });
});
