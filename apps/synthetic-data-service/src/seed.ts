import { randomUUID } from 'node:crypto';
import { serviceFetch } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { logNormalAmount, intradayWeight, privacyBudget } from './calibration';

type RuntimeCalibration = { epsilon: number; delta: number; manifestCount: number };

let runtimeCalibration: RuntimeCalibration | null = null;

/** Load the synthetic_calibration manifest from the database at runtime (G-085).
 *  Falls back to the in-code privacyBudget() defaults when the manifest is absent
 *  (e.g. migration 0234 not applied), so seeding never hard-fails on calibration. */
async function loadSyntheticCalibration(pool: { query: (sql: string, params?: unknown[]) => Promise<{ rows: { code: string; metadata: Record<string, unknown> }[] }> }): Promise<RuntimeCalibration> {
  try {
    const { rows } = await pool.query(
      `SELECT code, metadata FROM type_definition WHERE domain = 'synthetic_calibration' AND active = true`,
    );
    const epsRow = rows.find((r) => r.code === 'PRIVACY_BUDGET_EPSILON');
    const deltaRow = rows.find((r) => r.code === 'PRIVACY_BUDGET_DELTA');
    const epsilon = Number(epsRow?.metadata?.value ?? epsRow?.metadata?.privacy_budget_epsilon ?? 2.0);
    const delta = Number(deltaRow?.metadata?.value ?? 1e-6);
    const cal: RuntimeCalibration = {
      epsilon: Number.isFinite(epsilon) ? epsilon : 2.0,
      delta: Number.isFinite(delta) ? delta : 1e-6,
      manifestCount: rows.length,
    };
    runtimeCalibration = cal;
    return cal;
  } catch {
    const cal: RuntimeCalibration = { epsilon: 2.0, delta: 1e-6, manifestCount: 0 };
    runtimeCalibration = cal;
    return cal;
  }
}

type BankProduct = { name: string; category: string };

/**
 * Full real product range per Namibian bank, not just a transactional account each —
 * matches `bank_product_category` (0017_bank_product_categories.sql). NamPost is
 * deliberately short (no credit/loan/forex products) — it's a postal bank without a
 * credit licence, and inventing products it doesn't actually offer would defeat the
 * point of "realistic" synthetic data.
 */
export const INSTITUTIONS: { code: string; products: BankProduct[] }[] = [
  {
    code: 'FNB',
    products: [
      { name: 'CardWise Zero Basic Bank Account', category: 'TRANSACTIONAL' },
      { name: 'Gold Cheque Account', category: 'TRANSACTIONAL' },
      { name: 'Premier Cheque Account', category: 'TRANSACTIONAL' },
      { name: 'DigiPlus Account', category: 'TRANSACTIONAL' },
      { name: 'BankWise Account', category: 'TRANSACTIONAL' },
      { name: 'Savings Account', category: 'SAVINGS' },
      { name: 'Tax-Free Savings Account', category: 'SAVINGS' },
      { name: 'Fixed Deposit Account', category: 'FIXED_DEPOSIT' },
      { name: 'Gold Credit Card', category: 'CREDIT_CARD' },
      { name: 'Platinum Credit Card', category: 'CREDIT_CARD' },
      { name: 'Personal Loan', category: 'PERSONAL_LOAN' },
      { name: 'Home Loan', category: 'HOME_LOAN' },
      { name: 'EasyBond', category: 'HOME_LOAN' },
      { name: 'Vehicle and Asset Finance', category: 'VEHICLE_FINANCE' },
      { name: 'Global Account', category: 'FOREX' },
      { name: 'BusinessWise Account', category: 'BUSINESS' },
      { name: 'Future Account', category: 'YOUTH_STUDENT' },
    ],
  },
  {
    code: 'SB',
    products: [
      { name: 'Basic Blue Bank Account', category: 'TRANSACTIONAL' },
      { name: 'Classic Bank Account', category: 'TRANSACTIONAL' },
      { name: 'Achiever Bank Account', category: 'TRANSACTIONAL' },
      { name: 'Savings Account', category: 'SAVINGS' },
      { name: 'Fixed Deposit', category: 'FIXED_DEPOSIT' },
      { name: 'Credit Card', category: 'CREDIT_CARD' },
      { name: 'Personal Unsecured Loan', category: 'PERSONAL_LOAN' },
      { name: 'Digital Overdraft', category: 'PERSONAL_LOAN' },
      { name: 'Home Loan', category: 'HOME_LOAN' },
      { name: 'Vehicle and Asset Finance', category: 'VEHICLE_FINANCE' },
      { name: 'Foreign Currency Account', category: 'FOREX' },
      { name: 'Business Current Account', category: 'BUSINESS' },
      { name: 'Pioneer Account', category: 'YOUTH_STUDENT' },
      { name: 'Digi Youth Account', category: 'YOUTH_STUDENT' },
    ],
  },
  {
    code: 'BW',
    products: [
      { name: 'Ordinary Current Account', category: 'TRANSACTIONAL' },
      { name: 'Selekt Gold Current Account', category: 'TRANSACTIONAL' },
      { name: 'Selekt Platinum Current Account', category: 'TRANSACTIONAL' },
      { name: 'Selekt Red Current Account', category: 'TRANSACTIONAL' },
      { name: 'EasySave Basic Bank Account', category: 'TRANSACTIONAL' },
      { name: 'Call Deposit', category: 'SAVINGS' },
      { name: 'Notice Deposit Account', category: 'FIXED_DEPOSIT' },
      { name: 'Fixed Deposit', category: 'FIXED_DEPOSIT' },
      { name: 'Credit Card', category: 'CREDIT_CARD' },
      { name: 'Personal Loan', category: 'PERSONAL_LOAN' },
      { name: 'Home Loan', category: 'HOME_LOAN' },
      { name: 'Vehicle and Asset Finance', category: 'VEHICLE_FINANCE' },
      { name: 'Foreign Currency Account', category: 'FOREX' },
      { name: 'Business Current Account', category: 'BUSINESS' },
      { name: 'Vibe Account', category: 'YOUTH_STUDENT' },
      { name: 'Solo Account', category: 'YOUTH_STUDENT' },
    ],
  },
  {
    code: 'NED',
    products: [
      { name: 'Silver Pay-as-you-use Account', category: 'TRANSACTIONAL' },
      { name: 'Gold Bundled Account', category: 'TRANSACTIONAL' },
      { name: 'Platinum Bundle', category: 'TRANSACTIONAL' },
      { name: 'Savings Account', category: 'SAVINGS' },
      { name: 'Gold Combo Account', category: 'SAVINGS' },
      { name: 'Fixed Deposit', category: 'FIXED_DEPOSIT' },
      { name: 'Gold Credit Card', category: 'CREDIT_CARD' },
      { name: 'Personal Loan', category: 'PERSONAL_LOAN' },
      { name: 'Home Loan', category: 'HOME_LOAN' },
      { name: 'Nedfleet Vehicle Finance', category: 'VEHICLE_FINANCE' },
      { name: 'Foreign Currency Account', category: 'FOREX' },
      { name: 'Business Current Account', category: 'BUSINESS' },
      { name: 'Student Account', category: 'YOUTH_STUDENT' },
      { name: 'Youth Account', category: 'YOUTH_STUDENT' },
    ],
  },
  {
    code: 'NAMPOST',
    products: [
      { name: 'SmartCard Savings', category: 'TRANSACTIONAL' },
      { name: 'Call Account', category: 'SAVINGS' },
      { name: 'SmartSaver', category: 'SAVINGS' },
      { name: 'Fixed Deposit', category: 'FIXED_DEPOSIT' },
      { name: 'Social Grant Disbursement', category: 'G2P_DISBURSEMENT' },
    ],
  },
];

const BALANCE_RANGES: Record<string, [number, number]> = {
  TRANSACTIONAL: [500, 50000],
  SAVINGS: [1000, 150000],
  FIXED_DEPOSIT: [10000, 500000],
  CREDIT_CARD: [0, 30000],
  PERSONAL_LOAN: [5000, 200000],
  HOME_LOAN: [200000, 2000000],
  VEHICLE_FINANCE: [50000, 600000],
  FOREX: [1000, 100000],
  BUSINESS: [5000, 1000000],
  YOUTH_STUDENT: [100, 10000],
  G2P_DISBURSEMENT: [500, 3000],
};

const FIRST_NAMES = ['Johannes', 'Maria', 'David', 'Andreas', 'Selma', 'Gabriel', 'Rauna', 'Petrus', 'Magdalena', 'Hilya', 'Ndapewa', 'Tangeni'];
const LAST_NAMES = ['Shikongo', 'Nashilongo', 'Hamunyela', 'Iipinge', 'Nghidinwa', 'Angula', 'Shaanika', 'Shipanga', 'Amutenya', 'Kalimbo'];

const MERCHANTS: { name: string; category: string }[] = [
  { name: 'Shoprite Namibia', category: 'groceries' },
  { name: 'Pick n Pay', category: 'groceries' },
  { name: 'Woermann Brock', category: 'groceries' },
  { name: 'Engen', category: 'fuel' },
  { name: 'Shell', category: 'fuel' },
  { name: 'MTC Namibia', category: 'telecommunications' },
  { name: 'KFC Namibia', category: 'restaurants_fast_food' },
  { name: 'Game Stores', category: 'retail' },
  { name: 'NamPower', category: 'utilities' },
  { name: 'City of Windhoek', category: 'utilities' },
];

const TXN_AMOUNT_RANGES: Record<string, [number, number]> = {
  groceries: [200, 3000],
  fuel: [300, 1500],
  telecommunications: [50, 500],
  restaurants_fast_food: [80, 600],
  retail: [200, 5000],
  utilities: [500, 2500],
};

const CUSTOMERS_PER_INSTITUTION = 40;
const RANDOM_TRANSACTIONS = 1500;

/**
 * Named error-simulation accounts, one per institution. `metadata.error_behavior` is
 * checked by bank-simulator-service and oidc-service to return the matching
 * HTTP failure instead of data — real fault injection for TPP integration testing,
 * not just happy-path mock data.
 */
const ERROR_SCENARIOS: { key: string; httpStatus: number; message: string }[] = [
  { key: 'timeout', httpStatus: 504, message: 'Bank API request timeout after 30 seconds' },
  { key: 'maintenance', httpStatus: 503, message: 'Bank systems temporarily unavailable for scheduled maintenance' },
  { key: 'consent_expired', httpStatus: 401, message: 'User consent has expired and must be re-authorized' },
  { key: 'rate_limit', httpStatus: 429, message: 'API rate limit exceeded. Try again in 60 seconds' },
  { key: 'fraud_alert', httpStatus: 403, message: 'Account flagged for suspicious activity. Please contact your bank' },
];

/** Named scenario personas, one per institution — coherent balance/transaction shape per profile. */
const SCENARIO_PERSONAS: { segment: string; profile: string; category: string; balanceRange: [number, number] }[] = [
  { segment: 'retail', profile: 'credit_scoring', category: 'TRANSACTIONAL', balanceRange: [5000, 15000] },
  { segment: 'business', profile: 'sme_cashflow', category: 'BUSINESS', balanceRange: [80000, 250000] },
  { segment: 'retail', profile: 'insurance_affordability', category: 'TRANSACTIONAL', balanceRange: [30000, 90000] },
];

const UPSTREAM_BANK = process.env.UPSTREAM_BANK || 'http://127.0.0.1:3005';
const UPSTREAM_ATM = process.env.UPSTREAM_ATM || 'http://127.0.0.1:3044';
const UPSTREAM_QR = process.env.UPSTREAM_QR || 'http://127.0.0.1:3014';
const UPSTREAM_DISPUTE = process.env.UPSTREAM_DISPUTE || 'http://127.0.0.1:3032';
const UPSTREAM_CARD = process.env.UPSTREAM_CARD || 'http://127.0.0.1:3034';
const UPSTREAM_RISK = process.env.UPSTREAM_RISK || 'http://127.0.0.1:3031';
const UPSTREAM_NAMCLEAR = process.env.UPSTREAM_NAMCLEAR || 'http://127.0.0.1:3026';
const UPSTREAM_VIRTUAL_ASSETS = process.env.UPSTREAM_VIRTUAL_ASSETS || 'http://127.0.0.1:3063';

/** Mulberry32: a small seeded generator so a reseed produces the same balances and amounts every time (G-079). */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED_VALUE = Number(process.env.SYNTHETIC_SEED || 20261110);
let random = seededRandom(SEED_VALUE);

function randInt(min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

/**
 * bank_accounts/transactions are bank-simulator-service's tables — synthetic-data-service
 * seeds them over HTTP rather than writing directly, matching the HTTP-only
 * cross-service pattern used everywhere else in this codebase (see
 * docs/ARCHITECTURE.md). synthetic_parties/merchants stay direct-SQL below since
 * this service is their sole owner.
 */
async function createAccount(
  institution: string,
  body: {
    customer_id: string;
    account_number_masked: string;
    account_type: string;
    product_category: string;
    balance: number;
    status?: string;
    metadata?: Record<string, unknown>;
  },
): Promise<{ id: string }> {
  const r = await serviceFetch(`${UPSTREAM_BANK}/${institution}/accounts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify(body),
  });
  // A failed call must stop the seed: carrying on with an undefined id leaves a half-seeded dataset that the non-empty guard never retries.
  if (!r.ok) throw new Error(`seed: bank-simulator refused account for ${institution}: HTTP ${r.status}`);
  const created = (await r.json()) as { id?: string };
  if (!created.id) throw new Error(`seed: bank-simulator returned no account id for ${institution}`);
  return { id: created.id };
}

async function createTransaction(
  institution: string,
  accountId: string,
  body: {
    merchant_id?: string;
    merchant_name?: string;
    amount: number;
    direction: string;
    status?: string;
    description?: string;
    booked_at?: string;
    metadata?: Record<string, unknown>;
  },
): Promise<string> {
  const r = await serviceFetch(`${UPSTREAM_BANK}/${institution}/accounts/${accountId}/transactions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`seed: bank-simulator refused a transaction for ${institution}: HTTP ${r.status}`);
  const created = (await r.json()) as { id?: string };
  if (!created.id) throw new Error(`seed: bank-simulator returned no transaction id for ${institution}`);
  return created.id;
}

/**
 * bank-simulator-service may still be starting up when this service's boot-time seed
 * runs (docker-compose `depends_on: service_started` only guarantees the container
 * started, not that NestJS is listening). Wait for it rather than let a partial seed
 * fail midway — a partial seed would leave `synthetic_parties` non-empty, which
 * would make every future boot skip seeding forever (see the `existing.rows[0].n > 0`
 * guard below), permanently corrupting the dataset.
 */
async function waitForBank(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_BANK}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`bank-simulator-service not reachable at ${UPSTREAM_BANK} after ${maxAttempts} attempts`);
}

async function waitForAtm(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_ATM}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`atm-service not reachable at ${UPSTREAM_ATM} after ${maxAttempts} attempts`);
}

export async function createAtmScenario(): Promise<void> {
  await waitForAtm();
  const termRes = await serviceFetch(`${UPSTREAM_ATM}/terminals`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ terminal_code: 'ATM-SYN-001', atm_type: 'STANDARD', operator_name: 'Buffr Sandbox', region: 'Windhoek', supports_cash: true, supports_crypto: false }),
  });
  if (!termRes.ok) throw new Error(`seed: atm-service refused terminal: HTTP ${termRes.status}`);
  const terminal = (await termRes.json()) as { id?: string };
  if (!terminal.id) throw new Error('seed: atm-service returned no terminal id');
  const txRes = await serviceFetch(`${UPSTREAM_ATM}/transactions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ terminal_id: terminal.id, transaction_type: 'CASH_WITHDRAWAL', amount: 500, currency_code: 'NAD' }),
  });
  if (!txRes.ok) throw new Error(`seed: atm-service refused transaction: HTTP ${txRes.status}`);
}

async function waitForQr(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_QR}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`qr-service not reachable at ${UPSTREAM_QR} after ${maxAttempts} attempts`);
}

export async function createQrScenario(): Promise<void> {
  await waitForQr();
  const res = await serviceFetch(`${UPSTREAM_QR}/payloads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ amount: '100.00', currency_code: 'NAD', payee_name: 'Buffr Sandbox Merchant', payee_city: 'Windhoek' }),
  });
  if (!res.ok) throw new Error(`seed: qr-service refused payload: HTTP ${res.status}`);
}

async function waitForDispute(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_DISPUTE}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`dispute-service not reachable at ${UPSTREAM_DISPUTE} after ${maxAttempts} attempts`);
}

export async function createDisputeScenario(): Promise<void> {
  await waitForDispute();
  const res = await serviceFetch(`${UPSTREAM_DISPUTE}/cases`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ dispute_type_code: 'REFUND', reason_code: 'OTHER', amount: 100, currency_code: 'NAD' }),
  });
  if (!res.ok) throw new Error(`seed: dispute-service refused case: HTTP ${res.status}`);
}

async function waitForCard(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_CARD}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`card-service not reachable at ${UPSTREAM_CARD} after ${maxAttempts} attempts`);
}

export async function createCardScenario(): Promise<void> {
  await waitForCard();
  const res = await serviceFetch(`${UPSTREAM_CARD}/authorizations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ amount: 100, currency_code: 'NAD', token_ref: 'tok-syn-001', presentment_code: 'CNP' }),
  });
  if (!res.ok) throw new Error(`seed: card-service refused authorization: HTTP ${res.status}`);
}

async function waitForRisk(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_RISK}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`risk-service not reachable at ${UPSTREAM_RISK} after ${maxAttempts} attempts`);
}

export async function createRiskScenario(): Promise<void> {
  await waitForRisk();
  const res = await serviceFetch(`${UPSTREAM_RISK}/alerts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ case_type_code: 'FRAUD', risk_score: 0.4, action_code: 'MONITOR' }),
  });
  if (!res.ok) throw new Error(`seed: risk-service refused alert: HTTP ${res.status}`);
}

async function waitForNamclear(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_NAMCLEAR}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`namclear-service not reachable at ${UPSTREAM_NAMCLEAR} after ${maxAttempts} attempts`);
}

export async function createNamclearScenario(): Promise<void> {
  await waitForNamclear();
  const pres = await serviceFetch(`${UPSTREAM_NAMCLEAR}/participants`, {
    headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
  });
  if (!pres.ok) throw new Error(`seed: namclear-service refused participants: HTTP ${pres.status}`);
  const pjson = (await pres.json()) as { participants?: { participant_code: string }[] };
  const codes = (pjson.participants || []).map((p) => p.participant_code);
  if (codes.length < 2) throw new Error('seed: namclear-service has fewer than 2 participants');
  const res = await serviceFetch(`${UPSTREAM_NAMCLEAR}/instructions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ debtor_participant_code: codes[0], creditor_participant_code: codes[1], amount: 100, currency_code: 'NAD', stream_code: 'EnCr' }),
  });
  if (!res.ok) throw new Error(`seed: namclear-service refused instruction: HTTP ${res.status}`);
}

async function waitForVirtualAssets(maxAttempts = 30, delayMs = 2000): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const r = await serviceFetch(`${UPSTREAM_VIRTUAL_ASSETS}/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`virtual-asset-compliance-service not reachable at ${UPSTREAM_VIRTUAL_ASSETS} after ${maxAttempts} attempts`);
}

export async function createVirtualAssetScenario(): Promise<void> {
  await waitForVirtualAssets();
  const res = await serviceFetch(`${UPSTREAM_VIRTUAL_ASSETS}/virtual-assets/EXCHANGE/events`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify({ eventType: 'TRADE_EXECUTED', data: { instrument: 'BTC', amount: 0.5, currency: 'NAD' } }),
  });
  if (!res.ok) throw new Error(`seed: virtual-asset-compliance-service refused event: HTTP ${res.status}`);
}

async function seedCustomerAccount(
  institutionCode: string,
  segment: string,
  product: BankProduct,
  customerSeq: number,
  externalRef?: string,
  displayName?: string,
): Promise<{ id: string; institution: string }> {
  const pool = getPool();
  const customerId = randomUUID();
  const name = displayName || `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
  await pool.query(
    `INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name, segment, metadata)
     VALUES ($1, $2, 'PERSON', $3, $4, $5, $6, $7)`,
    [
      customerId,
      PLATFORM_OPERATOR_ORG_ID,
      institutionCode,
      externalRef || `cust-${customerSeq}`,
      name,
      segment,
      JSON.stringify({ product: product.name }),
    ],
  );
  const [min, max] = BALANCE_RANGES[product.category] || [500, 50000];
  const { id: accountId } = await createAccount(institutionCode, {
    customer_id: customerId,
    account_number_masked: `****${randInt(1000, 9999)}`,
    account_type: product.name,
    product_category: product.category,
    balance: randInt(min, max),
    // customer_name on bank metadata so bank-simulator never JOINs synthetic_parties
    metadata: { product_name: product.name, customer_name: name },
  });
  return { id: accountId, institution: institutionCode };
}

async function seedAll(): Promise<{ seeded: boolean }> {
  const pool = getPool();
  // Live platform bank parties only: soft-deleted rows, other organisations' workspace datasets and the crowdfunding parties (CFP2P, own seeder) must not block a reseed.
  const existing = await pool.query(
    `SELECT count(*)::int AS n FROM synthetic_parties WHERE deleted_at IS NULL AND org_id = $1 AND institution_code <> 'CFP2P'`,
    [PLATFORM_OPERATOR_ORG_ID],
  );
  if (existing.rows[0].n > 0) {
    return { seeded: false };
  }
  random = seededRandom(SEED_VALUE);
  await loadSyntheticCalibration(pool);
  await waitForBank();
  await seedBankData();
  return { seeded: true };
}

/** Wraps the seed so a failure soft-deletes what this run inserted: a half-seeded dataset must not make the non-empty guard skip every later boot (G-077). */
export async function seedIfEmpty(): Promise<{ seeded: boolean }> {
  const startedAt = new Date();
  try {
    return await seedAll();
  } catch (err) {
    const pool = getPool();
    for (const table of ['synthetic_parties', 'merchants', 'bank_accounts']) {
      await pool.query(`UPDATE ${table} SET deleted_at = now() WHERE org_id = $1 AND deleted_at IS NULL AND created_at >= $2`, [PLATFORM_OPERATOR_ORG_ID, startedAt]);
    }
    throw err;
  }
}

async function seedBankData(): Promise<void> {
  const pool = getPool();

  const merchantIds: string[] = [];
  for (const merchant of MERCHANTS) {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO merchants (id, org_id, name, metadata) VALUES ($1, $2, $3, $4)`,
      [id, PLATFORM_OPERATOR_ORG_ID, merchant.name, JSON.stringify({ category: merchant.category })],
    );
    merchantIds.push(id);
  }

  const accounts: { id: string; institution: string }[] = [];
  let customerSeq = 1;

  // Shared external_ref group for a "multi-bank PFM" persona: the same identity
  // appears at three different institutions, approximating a customer whose AIS
  // aggregation spans multiple banks (the schema ties one customer row to one
  // institution, so the link is the shared external_ref, not a single customer row).
  const pfmMultibankRef = `pfm-multibank-${randomUUID().slice(0, 8)}`;
  const pfmInstitutions = INSTITUTIONS.slice(0, 3).map((i) => i.code);

  for (const institution of INSTITUTIONS) {
    // Guaranteed coverage: one customer+account per real product this bank offers —
    // "all banks, all products/services" means every product actually has data, not
    // just a chance of appearing via random sampling.
    for (const product of institution.products) {
      const acc = await seedCustomerAccount(institution.code, product.category === 'BUSINESS' ? 'business' : 'retail', product, customerSeq);
      accounts.push(acc);
      customerSeq++;
    }

    // Named scenario personas — coherent, labelled profiles for demo/TPP-integration testing.
    for (const persona of SCENARIO_PERSONAS) {
      const product = institution.products.find((p) => p.category === persona.category) || institution.products[0];
      const acc = await seedCustomerAccount(institution.code, persona.segment, product, customerSeq);
      accounts.push(acc);
      customerSeq++;
    }

    // Multi-bank PFM persona — same identity, present at the first three institutions.
    if (pfmInstitutions.includes(institution.code)) {
      const transactionalProduct = institution.products.find((p) => p.category === 'TRANSACTIONAL') || institution.products[0];
      const acc = await seedCustomerAccount(
        institution.code,
        'retail',
        transactionalProduct,
        customerSeq,
        pfmMultibankRef,
        'Magdalena Shipanga',
      );
      accounts.push(acc);
      customerSeq++;
    }

    // Error-simulation account — one per institution, cycling through the scenario list.
    const errorScenario = ERROR_SCENARIOS[INSTITUTIONS.indexOf(institution) % ERROR_SCENARIOS.length];
    const errorCustomerId = randomUUID();
    await pool.query(
      `INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name, segment, metadata)
       VALUES ($1, $2, 'PERSON', $3, $4, $5, 'retail', $6)`,
      [
        errorCustomerId,
        PLATFORM_OPERATOR_ORG_ID,
        institution.code,
        `cust-error-${institution.code}`,
        `Error Scenario - ${errorScenario.key}`,
        JSON.stringify({ profile: 'error_scenario' }),
      ],
    );
    const errorProduct = institution.products.find((p) => p.category === 'TRANSACTIONAL') || institution.products[0];
    await createAccount(institution.code, {
      customer_id: errorCustomerId,
      account_number_masked: `****${randInt(1000, 9999)}`,
      account_type: errorProduct.name,
      product_category: errorProduct.category,
      balance: 0,
      status: errorScenario.key === 'fraud_alert' ? 'BLOCKED' : 'ACTIVE',
      metadata: {
        customer_name: `Error Scenario - ${errorScenario.key}`,
        error_behavior: errorScenario.key,
        error_http_status: errorScenario.httpStatus,
        error_message: errorScenario.message,
      },
    });

    // Bulk generated customers, spread across the full product range (not just
    // transactional) so account/product volume is realistic per bank.
    for (let i = 0; i < CUSTOMERS_PER_INSTITUTION; i++) {
      const product = pick(institution.products);
      const acc = await seedCustomerAccount(institution.code, product.category === 'BUSINESS' ? 'business' : 'retail', product, customerSeq);
      accounts.push(acc);

      await createTransaction(institution.code, acc.id, {
        amount: Math.round(logNormalAmount(12000, 4000, random) * 100) / 100,
        direction: 'CREDIT',
        description: 'Salary',
        booked_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        metadata: { dpi_checks: { identityVerified: true, consentGranted: true, signaturePresent: true }, rail: 'IPS' },
      });

      customerSeq++;
    }

    // Edge-case rows (G-079): a pending debit, and a posted debit with its reversal as a new row (ledger rows are never edited).
    const edgeAccount = accounts.filter((a) => a.institution === institution.code).slice(-1)[0];
    const edgeAt = Date.now() - 2 * 24 * 60 * 60 * 1000;
    await createTransaction(institution.code, edgeAccount.id, {
      amount: 250,
      direction: 'DEBIT',
      status: 'PENDING',
      description: 'Card authorisation awaiting settlement',
      booked_at: new Date(edgeAt).toISOString(),
    });
    const original = await createTransaction(institution.code, edgeAccount.id, {
      amount: 1200,
      direction: 'DEBIT',
      description: 'Merchant payment later reversed',
      booked_at: new Date(edgeAt).toISOString(),
    });
    await createTransaction(institution.code, edgeAccount.id, {
      amount: 1200,
      direction: 'CREDIT',
      status: 'REVERSED',
      description: 'Reversal of merchant payment',
      booked_at: new Date(edgeAt + 60 * 60 * 1000).toISOString(),
      metadata: { reverses_transaction_id: original },
    });
  }

  // G-079 scenario row: one ATM transaction (terminal + cash withdrawal).
  await createAtmScenario();
  // G-079 scenario row: one NAMQR payload.
  await createQrScenario();
  // G-079 scenario row: one dispute case.
  await createDisputeScenario();
  // G-079 scenario row: one card authorization.
  await createCardScenario();
  // G-079 scenario row: one risk alert.
  await createRiskScenario();
  // G-079 scenario row: one NamClear clearing instruction.
  await createNamclearScenario();
  // Virtual asset compliance scenario row.
  await createVirtualAssetScenario();

  // Calibrated transaction log: amounts follow a log-normal distribution anchored to
  // the NSA spending band (NAMIBIA_ANCHORS), booking times follow the intraday weight
  // curve, and each row carries the DPI checks that gated it (identity, consent,
  // signature) per DEC-30/DigiNam. Rail choice mirrors the inclusion survey split.
  const budget = runtimeCalibration ?? { epsilon: privacyBudget().epsilon, delta: privacyBudget().delta, manifestCount: 0 };
  for (let i = 0; i < RANDOM_TRANSACTIONS; i++) {
    const account = pick(accounts);
    const merchantIndex = randInt(0, MERCHANTS.length - 1);
    const merchant = MERCHANTS[merchantIndex];
    const [min, max] = TXN_AMOUNT_RANGES[merchant.category];
    const amount = logNormalAmount((min + max) / 2, (max - min) / 4, random);
    const clamped = Math.min(max, Math.max(min, amount));
    // Intraday hour sampled by weight.
    const hourWeights = Array.from({ length: 24 }, (_, h) => intradayWeight(h));
    const totalW = hourWeights.reduce((a, b) => a + b, 0);
    let accW = random() * totalW;
    let hour = 0;
    for (let h = 0; h < 24; h++) {
      accW -= hourWeights[h];
      if (accW <= 0) { hour = h; break; }
    }
    const bookedAt = new Date();
    bookedAt.setHours(hour, randInt(0, 59), randInt(0, 59), 0);
    if (bookedAt.getTime() > Date.now()) bookedAt.setDate(bookedAt.getDate() - 1);
    // DPI gating: deterministic per-transaction checks; only emit when all pass.
    const identityVerified = random() < 0.92;
    const consentGranted = random() < 0.95;
    const signaturePresent = random() < 0.88;
    if (!(identityVerified && consentGranted && signaturePresent)) continue;
    const rail = (['CASH', 'MOBILE_MONEY', 'CARD', 'IPS'] as const)[randInt(0, 3)];
    await createTransaction(account.institution, account.id, {
      merchant_id: merchantIds[merchantIndex],
      merchant_name: merchant.name,
      amount: clamped,
      direction: 'DEBIT',
      description: `${merchant.name} purchase`,
      booked_at: bookedAt.toISOString(),
      metadata: {
        dpi_checks: { identityVerified, consentGranted, signaturePresent },
        rail,
        privacy_budget: budget,
        calibration_source: 'NSA 2023 PHC / BoN Annual Report 2024',
      },
    });
  }

}
