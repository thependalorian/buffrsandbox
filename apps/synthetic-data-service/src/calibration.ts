/**
 * Calibration + agent-based population + transaction-log engine for the
 * synthetic-data-service (G-085). This module is the first concrete slice of
 * the three-layer engine described in docs/SYNTHETIC_DATA_ENGINE.md.
 *
 * Everything here is pure and deterministic given a seed: no DB, no HTTP.
 * The seeder (seed.ts) remains the orchestrator that persists rows; this
 * module supplies the calibrated distributions, the actor population and the
 * transaction log that the seeder will eventually persist instead of flat
 * random draws.
 */

import { seededRandom } from './seed.js';
export { seededRandom } from './seed.js';

export interface NamibiaAnchors {
  niss: { transactions2024: number; settledNadBn: number; txnPerSettlementDay: number };
  namclear: { transactions2025: number; valueNadBn: number; transactions2024: number; value2024NadBn: number };
  sadcRtgs: { totalProcessedRbn: number; namibiaSharePct: number; namibiaProcessedRbn: number };
  inclusion: {
    urbanPct: number;
    ruralPct: number;
    earnLe2000Pct: number;
    cashWithdraw1to5MonthlyPct: number;
    incomeViaBankAccountPct: number;
    incomeViaBankWalletPct: number;
  };
}

export const NAMIBIA_ANCHORS: NamibiaAnchors = {
  niss: { transactions2024: 100571, settledNadBn: 1269.14, txnPerSettlementDay: 333 },
  namclear: { transactions2025: 30_000_000, valueNadBn: 447, transactions2024: 26_000_000, value2024NadBn: 404 },
  sadcRtgs: { totalProcessedRbn: 2600, namibiaSharePct: 26, namibiaProcessedRbn: 690 },
  inclusion: {
    urbanPct: 91.7,
    ruralPct: 79.3,
    earnLe2000Pct: 54.1,
    cashWithdraw1to5MonthlyPct: 79.5,
    incomeViaBankAccountPct: 43.5,
    incomeViaBankWalletPct: 6.4,
  },
};

type IncomeBand = 'low' | 'mid' | 'high';

interface FinancialAccess {
  cash: boolean;
  mobileMoney: boolean;
  card: boolean;
  ips: boolean;
}

interface RailConstraints {
  canIps: boolean;
  merchantAcceptsCard: boolean;
  sadcParticipant: boolean;
}

export interface Persona {
  id: string;
  age: number;
  urban: boolean;
  region: string;
  householdSize: number;
  monthlyIncomeNad: number;
  incomeBand: IncomeBand;
  financialAccess: FinancialAccess;
  cashPreference: number;
  spendingPropensity: number;
  savingRate: number;
  remittanceFreq: number;
  grantEligible: boolean;
  railConstraints: RailConstraints;
}

// Namibia 2023 Population and Housing Census regions (NSA), with population weights and
// average household size. Source: db/reference/nsa/2023-census-geo.json (censusVintage 2023-phc).
interface CensusRegion {
  code: string;
  name: string;
  population2023: number;
  avgHouseholdSize: number | null;
}
const CENSUS_REGIONS: CensusRegion[] = [
  { code: 'ER', name: 'Erongo', population2023: 240206, avgHouseholdSize: 3.1 },
  { code: 'HA', name: 'Hardap', population2023: 106680, avgHouseholdSize: 3.6 },
  { code: 'KA', name: 'ǁKaras', population2023: 109893, avgHouseholdSize: 3.6 },
  { code: 'KE', name: 'Kavango East', population2023: 218421, avgHouseholdSize: 5.3 },
  { code: 'KW', name: 'Kavango West', population2023: 123266, avgHouseholdSize: 5.5 },
  { code: 'KH', name: 'Khomas', population2023: 494605, avgHouseholdSize: 3.6 },
  { code: 'KU', name: 'Kunene', population2023: 120762, avgHouseholdSize: 3.8 },
  { code: 'OW', name: 'Ohangwena', population2023: 337729, avgHouseholdSize: 4.8 },
  { code: 'OH', name: 'Omaheke', population2023: 102881, avgHouseholdSize: 3.6 },
  { code: 'OU', name: 'Omusati', population2023: 316671, avgHouseholdSize: 4.5 },
  { code: 'OS', name: 'Oshana', population2023: 230801, avgHouseholdSize: null },
  { code: 'OT', name: 'Oshikoto', population2023: 257302, avgHouseholdSize: null },
  { code: 'OD', name: 'Otjozondjupa', population2023: 220811, avgHouseholdSize: null },
  { code: 'ZA', name: 'Zambezi', population2023: 142373, avgHouseholdSize: 5.0 },
];
const REGION_TOTAL = CENSUS_REGIONS.reduce((a, r) => a + r.population2023, 0);

export interface PopulationOptions {
  count: number;
  seed: number;
}

/** Draw a single income from the NSA-style distribution (54.1% at <= N$2,000). */
export function sampleIncome(rng: () => number): number {
  // Mixture: low band (<=2000) 54.1%, mid band 30%, high band 15.9%.
  const u = rng();
  if (u < 0.541) return Math.round(200 + rng() * 1800);
  if (u < 0.841) return Math.round(2001 + rng() * 8000);
  return Math.round(10001 + rng() * 40000);
}

function incomeBandOf(income: number): IncomeBand {
  if (income <= 2000) return 'low';
  if (income <= 10000) return 'mid';
  return 'high';
}

export function generatePopulation(opts: PopulationOptions): Persona[] {
  const rng = seededRandom(opts.seed);
  const out: Persona[] = [];
  for (let i = 0; i < opts.count; i++) {
    // Region sampled by 2023 census population weight.
    let racc = rng() * REGION_TOTAL;
    let region: CensusRegion = CENSUS_REGIONS[0];
    for (const r of CENSUS_REGIONS) {
      racc -= r.population2023;
      if (racc <= 0) { region = r; break; }
    }
    // Urban/rural: national urban share 49.46% (NSA 2023); Khomas/Erongo denser.
    const urbanBase = region.code === 'KH' ? 0.85 : region.code === 'ER' ? 0.7 : region.code === 'OS' ? 0.45 : 0.35;
    const urban = rng() < urbanBase;
    // Age from census bands (15-59: 56.1%, 60+: 6.8% of total; adults only).
    const ab = rng();
    let age: number;
    if (ab < 0.561 / (0.561 + 0.068)) {
      age = Math.round(15 + rng() * 44); // 15-59
    } else {
      age = Math.round(60 + rng() * 30); // 60-90
    }
    if (age < 18) age = 18;
    const hhBase = region.avgHouseholdSize ?? 4.0;
    const householdSize = Math.max(1, Math.round(hhBase + (rng() - 0.5) * 1.5));
    const monthlyIncomeNad = sampleIncome(rng);
    const band = incomeBandOf(monthlyIncomeNad);
    const cashPrefBase = urban ? 0.35 : 0.65;
    const cashPreference = Math.min(1, Math.max(0, cashPrefBase + (rng() - 0.5) * 0.3));
    const financialAccess: FinancialAccess = {
      cash: true,
      mobileMoney: rng() < (urban ? 0.55 : 0.35),
      card: rng() < (urban ? 0.6 : 0.25),
      ips: rng() < (urban ? 0.45 : 0.15),
    };
    // Rail constraints: rural/low-income actors may lack IPS; merchants may not accept card.
    const railConstraints: RailConstraints = {
      canIps: financialAccess.ips,
      merchantAcceptsCard: rng() < (urban ? 0.75 : 0.35),
      sadcParticipant: rng() < 0.05,
    };
    out.push({
      id: `syn-persona-${i + 1}`,
      age,
      urban,
      region: region.name,
      householdSize,
      monthlyIncomeNad,
      incomeBand: band,
      financialAccess,
      cashPreference,
      spendingPropensity: 0.4 + rng() * 0.5,
      savingRate: 0.05 + rng() * 0.25,
      remittanceFreq: Math.round(rng() * 4),
      grantEligible: monthlyIncomeNad <= 2000 && rng() < 0.4,
      railConstraints,
    });
  }
  return out;
}

/** Log-normal draw calibrated to a mean/stddev (amounts in NAD). */
export function logNormalAmount(mean: number, stdDev: number, rng: () => number): number {
  // Method of moments for log-normal: mu = ln(mean^2 / sqrt(mean^2+sd^2)), sigma = sqrt(ln(1+sd^2/mean^2)).
  const variance = stdDev * stdDev;
  const sigma2 = Math.log(1 + variance / (mean * mean));
  const sigma = Math.sqrt(sigma2);
  const mu = Math.log(mean) - sigma2 / 2;
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const value = Math.exp(mu + sigma * z);
  return Math.max(1, Math.round(value));
}

/** Intraday weight: peaks morning, lunch, after-work. */
export function intradayWeight(hour: number): number {
  const peaks = [8, 12, 17];
  let w = 0.2;
  for (const p of peaks) {
    const d = Math.abs(hour - p);
    w += Math.exp(-d * d / 8);
  }
  return w;
}

/** Monthly seasonality weight: grant/salary day + month-end bills. */
export function monthlyWeight(dayOfMonth: number): number {
  let w = 0.3;
  // salary day ~25th, grant day ~1st..5th, month-end bills ~28th..31st
  if (dayOfMonth <= 5) w += 0.9;
  if (dayOfMonth >= 24 && dayOfMonth <= 26) w += 1.0;
  if (dayOfMonth >= 28) w += 0.7;
  if (dayOfMonth >= 14 && dayOfMonth <= 16) w += 0.3; // mid-month
  return w;
}

/** Logistic rail choice: amount + payee acceptance + persona cash preference. */
export function railChoice(
  amount: number,
  persona: Persona,
  rng: () => number,
): 'CASH' | 'MOBILE_MONEY' | 'CARD' | 'IPS' {
  // IPS restricted by constraint; card restricted by merchant acceptance.
  const ipsAllowed = persona.railConstraints.canIps;
  const cardAllowed = persona.financialAccess.card && persona.railConstraints.merchantAcceptsCard;
  // logistic score for digital vs cash
  const digitalScore =
    -1.2 +
    0.0003 * amount +
    (persona.urban ? 0.6 : -0.4) +
    (persona.financialAccess.mobileMoney ? 0.5 : 0) +
    (persona.incomeBand === 'high' ? 0.4 : persona.incomeBand === 'low' ? -0.3 : 0);
  const digitalProb = 1 / (1 + Math.exp(-digitalScore));
  // cash preference pulls toward cash
  const cashProb = Math.min(0.95, Math.max(0.05, persona.cashPreference * (1 - digitalProb * 0.5)));
  const r = rng();
  if (r < cashProb) return 'CASH';
  const rem = (r - cashProb) / (1 - cashProb);
  // among digital rails
  const ipsWeight = ipsAllowed ? 0.35 : 0;
  const cardWeight = cardAllowed ? 0.3 : 0;
  const mmWeight = persona.financialAccess.mobileMoney ? 0.35 : 0;
  const total = ipsWeight + cardWeight + mmWeight;
  if (total <= 0) return 'CASH';
  const t = rem * total;
  if (t < mmWeight) return 'MOBILE_MONEY';
  if (t < mmWeight + cardWeight) return 'CARD';
  if (ipsAllowed) return 'IPS';
  return cardAllowed ? 'CARD' : (persona.financialAccess.mobileMoney ? 'MOBILE_MONEY' : 'CASH');
}

/** Laplace noise for differential privacy on a scalar. */
export function laplaceNoise(scale: number, rng: () => number): number {
  const u = rng() - 0.5;
  return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
}

export interface PrivacyBudget {
  epsilon: number;
  delta: number;
}

export function privacyBudget(): PrivacyBudget {
  return { epsilon: 2.0, delta: 1e-6 };
}

/** Calibrate a statistic under Laplace mechanism (epsilon share). */
export function calibrateStatistic(raw: number, sensitivity: number, epsilonShare: number, rng: () => number): number {
  const scale = sensitivity / Math.max(1e-9, epsilonShare);
  return raw + laplaceNoise(scale, rng);
}

export interface SyntheticTransaction {
  id: string;
  personaId: string;
  rail: ReturnType<typeof railChoice>;
  amountNad: number;
  bookedAt: string; // ISO
  merchantCategory: string;
  dpiChecks: string[];
  institutionCode: string;
  privacyBudget: PrivacyBudget;
}

export interface TransactionLogOptions {
  population: Persona[];
  days: number;
  seed: number;
  transactionsPerDay: number;
}

const MERCHANT_CATEGORIES = ['groceries', 'fuel', 'telecommunications', 'restaurants_fast_food', 'retail', 'utilities'];

export function generateTransactionLog(opts: TransactionLogOptions): SyntheticTransaction[] {
  const rng = seededRandom(opts.seed ^ 0x9e3779b9);
  const out: SyntheticTransaction[] = [];
  const start = Date.parse('2026-01-01T00:00:00.000Z') - opts.days * 24 * 60 * 60 * 1000;
  let seq = 0;
  for (let d = 0; d < opts.days; d++) {
    const dayOfMonth = new Date(start + d * 24 * 60 * 60 * 1000).getDate();
    const dw = monthlyWeight(dayOfMonth);
    const nToday = Math.max(1, Math.round(opts.transactionsPerDay * dw * (0.8 + rng() * 0.4)));
    for (let t = 0; t < nToday; t++) {
      const hour = Math.floor(rng() * 24);
      const hw = intradayWeight(hour);
      if (rng() > hw / 2.5) continue; // thin out off-peak
      const persona = opts.population[Math.floor(rng() * opts.population.length)];
      // amount calibrated: retail mean 1200, tail std 2500 (log-normal)
      const amount = logNormalAmount(1200, 2500, rng);
      const rail = railChoice(amount, persona, rng);
      const institutionCode = persona.urban ? 'FNB' : 'NAMPOST';
      const dpiChecks = ['e-ID'];
      if (amount > 5000) dpiChecks.push('KYC');
      if (rail === 'IPS' || rail === 'CARD') dpiChecks.push('consent');
      const bookedAt = new Date(start + d * 24 * 60 * 60 * 1000 + hour * 60 * 60 * 1000 + Math.floor(rng() * 3600) * 1000).toISOString();
      out.push({
        id: `syn-txn-${++seq}`,
        personaId: persona.id,
        rail,
        amountNad: amount,
        bookedAt,
        merchantCategory: MERCHANT_CATEGORIES[Math.floor(rng() * MERCHANT_CATEGORIES.length)],
        dpiChecks,
        institutionCode,
        privacyBudget: privacyBudget(),
      });
    }
  }
  return out;
}

/** Graph fidelity: degree distribution + clustering coefficient of transaction network. */
export function graphMetrics(edges: { from: string; to: string }[]): {
  degree: Record<string, number>;
  clusteringCoefficient: number;
  avgDegree: number;
  nodeCount: number;
  edgeCount: number;
} {
  const adj = new Map<string, Set<string>>();
  const add = (n: string) => {
    if (!adj.has(n)) adj.set(n, new Set());
  };
  for (const e of edges) {
    add(e.from);
    add(e.to);
    adj.get(e.from)!.add(e.to);
    adj.get(e.to)!.add(e.from);
  }
  const degree: Record<string, number> = {};
  for (const [n, s] of adj) degree[n] = s.size;
  // clustering coefficient: triangles / triples
  let triangles = 0;
  let triples = 0;
  for (const [n, nbrs] of adj) {
    const nbrArr = [...nbrs];
    triples += (nbrArr.length * (nbrArr.length - 1)) / 2;
    for (let i = 0; i < nbrArr.length; i++) {
      for (let j = i + 1; j < nbrArr.length; j++) {
        if (adj.get(nbrArr[i])?.has(nbrArr[j])) triangles++;
      }
    }
  }
  const clusteringCoefficient = triples > 0 ? triangles / triples : 0;
  const totalDeg = Object.values(degree).reduce((a, b) => a + b, 0);
  const nodeCount = adj.size;
  return {
    degree,
    clusteringCoefficient,
    avgDegree: nodeCount > 0 ? totalDeg / nodeCount : 0,
    nodeCount,
    edgeCount: edges.length,
  };
}

/** Build transaction-network edges (persona -> merchant category node) for graph fidelity. */
export function transactionEdges(txns: SyntheticTransaction[]): { from: string; to: string }[] {
  return txns.map((t) => ({ from: t.personaId, to: `m:${t.merchantCategory}` }));
}

/** SSE between synthetic and real aggregate vectors. */
export function sumSquaredError(synthetic: number[], real: number[]): number {
  const n = Math.min(synthetic.length, real.length);
  let s = 0;
  for (let i = 0; i < n; i++) {
    const d = synthetic[i] - real[i];
    s += d * d;
  }
  return s;
}
