import { INSTITUTION_PACKS, type FidelityTag } from '../../institution-packs/src/index';

/** Build phases of the digital bank guide (docs/institutions/CREATING_A_DIGITAL_BANK.md). */
export const PHASES = ['PRODUCT_SYNC', 'PAYMENT_REALISM', 'CHANNEL', 'RISK_DEMO', 'NATIONAL_SIMULATION'] as const;
type Phase = (typeof PHASES)[number];

export type Scenario = {
  id: string;
  institution_code: string;
  phase: Phase;
  /** BA pack file the scenario cites, under docs/institutions/<ba_dir>/bian/. */
  ba_file: string;
  fidelity: FidelityTag;
  /** Live rail or service the scenario drives; null when the line stays a Documented-gap label. */
  runs_on: string | null;
  /** Test that executes it today; null means registered only. */
  executed_by: string | null;
};

const RISK_DEMO_TEST = 'apps/reglens-service/src/lifecycle.test.ts';
const NATIONAL_TEST = 'packages/national-simulation/src/national-simulation.test.ts';
// The national test settles an instant payment as debtor for every institution pack.
const EXECUTED_PAYMENT = new Set(['BW', 'FNB', 'SB', 'NED', 'NAMPOST']);

/** The national simulation scenarios, derived from the institution packs: a product sync and an instant payment for every institution, plus one for each documented gap. */
export const SCENARIOS: readonly Scenario[] = INSTITUTION_PACKS.flatMap((p): Scenario[] => [
  { id: `${p.code}-PRODUCT-SYNC`, institution_code: p.code, phase: 'PRODUCT_SYNC', ba_file: 'ba_products.md', fidelity: 'Seeded', runs_on: 'synthetic-data-service seed; bank-simulator-service /bank/:code/products', executed_by: null },
  { id: `${p.code}-PAYMENT-INSTANT`, institution_code: p.code, phase: 'PAYMENT_REALISM', ba_file: 'ba_operations.md', fidelity: 'Live', runs_on: 'ips-service /payments', executed_by: EXECUTED_PAYMENT.has(p.code) ? NATIONAL_TEST : null },
  ...p.documented_gaps.map((g): Scenario => ({
    id: g.scenario_id, institution_code: p.code, phase: g.ba_file === 'ba_channels.md' ? 'CHANNEL' : 'PRODUCT_SYNC', ba_file: g.ba_file, fidelity: g.tag, runs_on: null, executed_by: null,
  })),
  { id: `${p.code}-RISK-DEMO`, institution_code: p.code, phase: 'RISK_DEMO', ba_file: 'ba_finance_and_risk_management.md', fidelity: 'Documented-gap', runs_on: 'reglens-service Observation Deck (human review before publish)', executed_by: RISK_DEMO_TEST },
]);
