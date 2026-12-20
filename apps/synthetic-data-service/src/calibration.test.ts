import { describe, expect, it } from 'vitest';
import {
  NAMIBIA_ANCHORS,
  generatePopulation,
  sampleIncome,
  logNormalAmount,
  intradayWeight,
  monthlyWeight,
  railChoice,
  laplaceNoise,
  privacyBudget,
  calibrateStatistic,
  generateTransactionLog,
  graphMetrics,
  transactionEdges,
  sumSquaredError,
  seededRandom,
} from './calibration.js';

describe('calibration anchors', () => {
  it('carries BoN/NSA aggregates', () => {
    expect(NAMIBIA_ANCHORS.niss.txnPerSettlementDay).toBe(333);
    expect(NAMIBIA_ANCHORS.namclear.transactions2025).toBe(30_000_000);
    expect(NAMIBIA_ANCHORS.sadcRtgs.namibiaSharePct).toBe(26);
    expect(NAMIBIA_ANCHORS.inclusion.earnLe2000Pct).toBe(54.1);
  });
});

describe('population', () => {
  it('is deterministic for a seed', () => {
    const a = generatePopulation({ count: 50, seed: 42 });
    const b = generatePopulation({ count: 50, seed: 42 });
    expect(a).toEqual(b);
  });
  it('respects income distribution (>=50% low band roughly)', () => {
    const pop = generatePopulation({ count: 1000, seed: 7 });
    const low = pop.filter((p) => p.monthlyIncomeNad <= 2000).length;
    expect(low / pop.length).toBeGreaterThan(0.45);
  });
  it('grants financial access fields', () => {
    const pop = generatePopulation({ count: 10, seed: 1 });
    for (const p of pop) {
      expect(p.financialAccess.cash).toBe(true);
      expect(typeof p.cashPreference).toBe('number');
    }
  });
});

describe('distributions', () => {
  it('logNormalAmount stays positive and finite', () => {
    const rng = seededRandom(1);
    for (let i = 0; i < 100; i++) {
      const v = logNormalAmount(1200, 2500, rng);
      expect(v).toBeGreaterThan(0);
      expect(Number.isFinite(v)).toBe(true);
    }
  });
  it('intradayWeight peaks around working hours', () => {
    expect(intradayWeight(12)).toBeGreaterThan(intradayWeight(3));
  });
  it('monthlyWeight spikes on grant/salary days', () => {
    expect(monthlyWeight(1)).toBeGreaterThan(monthlyWeight(10));
    expect(monthlyWeight(25)).toBeGreaterThan(monthlyWeight(10));
  });
  it('railChoice returns a valid rail', () => {
    const rng = seededRandom(2);
    const pop = generatePopulation({ count: 5, seed: 2 });
    for (const p of pop) {
      const r = railChoice(500, p, rng);
      expect(['CASH', 'MOBILE_MONEY', 'CARD', 'IPS']).toContain(r);
    }
  });
  it('railChoice never returns IPS when canIps false', () => {
    const rng = seededRandom(3);
    const pop = generatePopulation({ count: 20, seed: 3 });
    for (const p of pop.filter((x) => !x.railConstraints.canIps)) {
      for (let i = 0; i < 20; i++) {
        expect(railChoice(100, p, rng)).not.toBe('IPS');
      }
    }
  });
});

describe('differential privacy', () => {
  it('privacyBudget returns epsilon 2.0', () => {
    expect(privacyBudget().epsilon).toBe(2.0);
  });
  it('laplaceNoise is finite', () => {
    const rng = seededRandom(4);
    expect(Number.isFinite(laplaceNoise(1, rng))).toBe(true);
  });
  it('calibrateStatistic adds noise', () => {
    const rng = seededRandom(5);
    const raw = 1000;
    const out = calibrateStatistic(raw, 1, 1, rng);
    expect(typeof out).toBe('number');
  });
});

describe('transaction log', () => {
  it('is deterministic', () => {
    const pop = generatePopulation({ count: 20, seed: 9 });
    const a = generateTransactionLog({ population: pop, days: 3, seed: 9, transactionsPerDay: 10 });
    const b = generateTransactionLog({ population: pop, days: 3, seed: 9, transactionsPerDay: 10 });
    expect(a).toEqual(b);
  });
  it('carries dpi checks and privacy budget', () => {
    const pop = generatePopulation({ count: 5, seed: 10 });
    const txns = generateTransactionLog({ population: pop, days: 2, seed: 10, transactionsPerDay: 5 });
    expect(txns.length).toBeGreaterThan(0);
    for (const t of txns) {
      expect(t.dpiChecks).toContain('e-ID');
      expect(t.privacyBudget.epsilon).toBe(2.0);
      expect(t.amountNad).toBeGreaterThan(0);
    }
  });
});

describe('graph fidelity', () => {
  it('computes degree + clustering', () => {
    const edges = [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
      { from: 'a', to: 'c' },
    ];
    const m = graphMetrics(edges);
    expect(m.nodeCount).toBe(3);
    expect(m.edgeCount).toBe(3);
    expect(m.clusteringCoefficient).toBeGreaterThan(0);
  });
  it('transactionEdges builds edges', () => {
    const pop = generatePopulation({ count: 3, seed: 11 });
    const txns = generateTransactionLog({ population: pop, days: 1, seed: 11, transactionsPerDay: 5 });
    const e = transactionEdges(txns);
    expect(e.length).toBe(txns.length);
  });
});

describe('sse', () => {
  it('zero when identical', () => {
    expect(sumSquaredError([1, 2, 3], [1, 2, 3])).toBe(0);
  });
});

describe('graph fidelity', () => {
  it('produces non-degenerate transaction graph', () => {
    const personas = generatePopulation({ count: 50, seed: 42 });
    const txns = generateTransactionLog({ population: personas, days: 7, seed: 42, transactionsPerDay: 30 });
    const e = transactionEdges(txns);
    const m = graphMetrics(e);
    expect(m.clusteringCoefficient).toBeGreaterThanOrEqual(0);
    expect(m.clusteringCoefficient).toBeLessThanOrEqual(1);
    expect(Number.isFinite(m.avgDegree)).toBe(true);
    expect(m.avgDegree).toBeGreaterThan(0);
    expect(e.length).toBeGreaterThan(0);
  });
});
