import { randomUUID } from 'node:crypto';
import { serviceFetch } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

type BankProduct = { name: string; category: string };

/**
 * Full real product range per Namibian bank, not just a transactional account each —
 * matches `bank_product_category` (0017_bank_product_categories.sql). NamPost is
 * deliberately short (no credit/loan/forex products) — it's a postal bank without a
 * credit licence, and inventing products it doesn't actually offer would defeat the
 * point of "realistic" synthetic data.
 */
const INSTITUTIONS: { code: string; products: BankProduct[] }[] = [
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
      { name: 'Customer Foreign Currency Account', category: 'FOREX' },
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
      { name: 'Social Grant Disbursement Account', category: 'G2P_DISBURSEMENT' },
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
 * checked by bank-simulator-service and open-banking-service to return the matching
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

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

/**
 * bank_accounts/transactions are bank-simulator-service's tables — synthetic-data-service
 * seeds them over HTTP rather than writing directly, matching the HTTP-only
 * cross-service pattern used everywhere else in this codebase (see
 * docs/service-boundaries.md). synthetic_parties/merchants stay direct-SQL below since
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
  return r.json() as Promise<{ id: string }>;
}

async function createTransaction(
  institution: string,
  accountId: string,
  body: {
    merchant_id?: string;
    merchant_name?: string;
    amount: number;
    direction: string;
    description?: string;
    booked_at?: string;
  },
): Promise<void> {
  await serviceFetch(`${UPSTREAM_BANK}/${institution}/accounts/${accountId}/transactions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': PLATFORM_OPERATOR_ORG_ID },
    body: JSON.stringify(body),
  });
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

export async function seedIfEmpty(): Promise<{ seeded: boolean }> {
  const pool = getPool();
  const existing = await pool.query('SELECT count(*)::int AS n FROM synthetic_parties');
  if (existing.rows[0].n > 0) {
    return { seeded: false };
  }
  await waitForBank();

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
        amount: randInt(5000, 50000),
        direction: 'CREDIT',
        description: 'Salary',
        booked_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      });

      customerSeq++;
    }
  }

  for (let i = 0; i < RANDOM_TRANSACTIONS; i++) {
    const account = pick(accounts);
    const merchantIndex = randInt(0, MERCHANTS.length - 1);
    const merchant = MERCHANTS[merchantIndex];
    const [min, max] = TXN_AMOUNT_RANGES[merchant.category];
    const amount = randInt(min, max);
    const hoursAgo = randInt(1, 24 * 60);
    await createTransaction(account.institution, account.id, {
      merchant_id: merchantIds[merchantIndex],
      merchant_name: merchant.name,
      amount,
      direction: 'DEBIT',
      description: `${merchant.name} purchase`,
      booked_at: new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString(),
    });
  }

  return { seeded: true };
}
