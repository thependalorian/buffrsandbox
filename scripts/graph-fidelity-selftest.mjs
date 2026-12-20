// scripts/graph-fidelity-selftest.mjs
// Self-test: the synthetic transaction graph must produce non-degenerate fidelity
// metrics (clustering coefficient in [0,1], mean degree > 0) for the calibrated
// transaction log. Runs the pure calibration module (no DB, no services).
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const mod = await import(pathToFileURL(path.resolve('apps/synthetic-data-service/src/calibration.ts')).href);
const { generateTransactionLog, graphMetrics, transactionEdges } = mod;

// Build a small synthetic population-free transaction log using the engine's own
// generator with a fixed seed; graphMetrics is computed on the resulting edges.
const edges = [];
// transactionEdges needs transactions; generateTransactionLog needs personas. Use
// generatePopulation then generateTransactionLog.
const personas = mod.generatePopulation({ count: 50, seed: 42 });
const txns = mod.generateTransactionLog({ population: personas, days: 7, seed: 42, transactionsPerDay: 30 });
const e = mod.transactionEdges(txns);
const m = mod.graphMetrics(e);

if (!Number.isFinite(m.clusteringCoefficient) || m.clusteringCoefficient < 0 || m.clusteringCoefficient > 1) {
  console.error('FAIL: clustering coefficient out of range:', m.clusteringCoefficient);
  process.exit(1);
}
if (!Number.isFinite(m.avgDegree) || m.avgDegree <= 0) {
  console.error('FAIL: avg degree not positive:', m.avgDegree);
  process.exit(1);
}
console.log(`ok: graph fidelity clustering=${m.clusteringCoefficient.toFixed(4)} avgDegree=${m.avgDegree.toFixed(4)} edges=${e.length}`);
process.exit(0);
