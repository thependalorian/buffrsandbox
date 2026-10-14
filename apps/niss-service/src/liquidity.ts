// Liquidity and gridlock simulation for a queued real-time gross settlement system.
// A simulation of behaviour, not a connection to any operator. All amounts are integer
// cents so no rounding enters the arithmetic.

export type Participant = { id: string; opening: number; credit?: number };
export type SimPayment = { id: string; from: string; to: string; amount: number; time: number; priority?: number };
export type Config = { algorithm: "FIFO" | "BYPASS"; offset: boolean };

export type PaymentOutcome = { id: string; settled: boolean; settledTime: number | null; delay: number | null; viaOffset: boolean };
export type Result = {
  config: Config;
  settledCount: number;
  settledValue: number;
  unsettledCount: number;
  unsettledValue: number;
  maxDelay: number;
  averageDelay: number;
  peakQueueCount: number;
  peakQueueValue: number;
  peakLiquidityUse: Record<string, number>;
  gridlockDetected: boolean;
  endBalances: Record<string, number>;
  outcomes: PaymentOutcome[];
};

export function validateScenario(participants: Participant[], payments: SimPayment[]): string | null {
  if (!Array.isArray(participants) || participants.length < 2) return "at_least_two_participants_required";
  const ids = new Set<string>();
  for (const p of participants) {
    if (!p.id || ids.has(p.id)) return "participant_ids_must_be_unique";
    if (!Number.isInteger(p.opening) || p.opening < 0) return "opening_must_be_a_non_negative_integer_in_cents";
    if (p.credit !== undefined && (!Number.isInteger(p.credit) || p.credit < 0)) return "credit_must_be_a_non_negative_integer_in_cents";
    ids.add(p.id);
  }
  if (!Array.isArray(payments) || payments.length === 0) return "at_least_one_payment_required";
  const seen = new Set<string>();
  for (const x of payments) {
    if (!x.id || seen.has(x.id)) return "payment_ids_must_be_unique";
    if (!ids.has(x.from) || !ids.has(x.to) || x.from === x.to) return "payment_participants_must_be_two_known_participants";
    if (!Number.isInteger(x.amount) || x.amount <= 0) return "amount_must_be_a_positive_integer_in_cents";
    if (!Number.isInteger(x.time) || x.time < 0) return "time_must_be_a_non_negative_integer";
    seen.add(x.id);
  }
  return null;
}

/** The largest set of queued payments which settle together once their payers' net positions are covered. */
export function offsetSubset(queue: SimPayment[], balances: Record<string, number>, credit: Record<string, number>): SimPayment[] {
  let set = [...queue];
  for (;;) {
    const net: Record<string, number> = {};
    for (const p of set) {
      net[p.from] = (net[p.from] ?? 0) - p.amount;
      net[p.to] = (net[p.to] ?? 0) + p.amount;
    }
    const short = Object.keys(net).filter((id) => (balances[id] ?? 0) + (credit[id] ?? 0) + net[id] < 0);
    if (short.length === 0) return set;
    const drop = new Set(short);
    const next = set.filter((p) => !drop.has(p.from));
    if (next.length === set.length) return [];
    set = next;
  }
}

export function simulate(participants: Participant[], payments: SimPayment[], config: Config): Result {
  const balances: Record<string, number> = {};
  const credit: Record<string, number> = {};
  const lowest: Record<string, number> = {};
  for (const p of participants) {
    balances[p.id] = p.opening;
    credit[p.id] = p.credit ?? 0;
    lowest[p.id] = p.opening;
  }
  const order = [...payments].sort((a, b) => a.time - b.time || (b.priority ?? 0) - (a.priority ?? 0) || a.id.localeCompare(b.id));
  const outcomes = new Map<string, PaymentOutcome>(payments.map((p) => [p.id, { id: p.id, settled: false, settledTime: null, delay: null, viaOffset: false }]));
  let queue: SimPayment[] = [];
  let peakQueueCount = 0;
  let peakQueueValue = 0;
  let gridlockDetected = false;

  const settle = (p: SimPayment, at: number, viaOffset: boolean) => {
    balances[p.from] -= p.amount;
    balances[p.to] += p.amount;
    lowest[p.from] = Math.min(lowest[p.from], balances[p.from]);
    outcomes.set(p.id, { id: p.id, settled: true, settledTime: at, delay: at - p.time, viaOffset });
    queue = queue.filter((q) => q.id !== p.id);
  };
  const affordable = (p: SimPayment) => balances[p.from] + credit[p.from] >= p.amount;

  const drain = (at: number) => {
    for (let moved = true; moved; ) {
      moved = false;
      const heads = new Set<string>();
      for (const p of [...queue]) {
        if (config.algorithm === "FIFO") {
          if (heads.has(p.from)) continue;
          heads.add(p.from);
        }
        if (affordable(p)) {
          settle(p, at, false);
          moved = true;
        } else if (config.algorithm === "FIFO") {
          continue;
        }
      }
    }
  };

  const times = [...new Set(order.map((p) => p.time))];
  for (const t of times) {
    queue.push(...order.filter((p) => p.time === t));
    drain(t);
    if (queue.length > 0) {
      const subset = offsetSubset(queue, balances, credit);
      if (subset.length > 0) {
        gridlockDetected = true;
        if (config.offset) {
          for (const p of subset) settle(p, t, true);
          drain(t);
        }
      }
    }
    peakQueueCount = Math.max(peakQueueCount, queue.length);
    peakQueueValue = Math.max(peakQueueValue, queue.reduce((s, p) => s + p.amount, 0));
  }

  const out = [...outcomes.values()];
  const done = out.filter((o) => o.settled);
  const valueOf = (id: string) => payments.find((p) => p.id === id)!.amount;
  const delays = done.map((o) => o.delay as number);
  const peak: Record<string, number> = {};
  for (const p of participants) peak[p.id] = Math.max(0, p.opening - lowest[p.id]);
  return {
    config,
    settledCount: done.length,
    settledValue: done.reduce((s, o) => s + valueOf(o.id), 0),
    unsettledCount: out.length - done.length,
    unsettledValue: out.filter((o) => !o.settled).reduce((s, o) => s + valueOf(o.id), 0),
    maxDelay: delays.length ? Math.max(...delays) : 0,
    averageDelay: delays.length ? Math.round((delays.reduce((a, b) => a + b, 0) / delays.length) * 100) / 100 : 0,
    peakQueueCount,
    peakQueueValue,
    peakLiquidityUse: peak,
    gridlockDetected,
    endBalances: balances,
    outcomes: out,
  };
}

export const CONFIGS: Config[] = [
  { algorithm: "FIFO", offset: false },
  { algorithm: "BYPASS", offset: false },
  { algorithm: "FIFO", offset: true },
  { algorithm: "BYPASS", offset: true },
];

export function compare(participants: Participant[], payments: SimPayment[]): Result[] {
  return CONFIGS.map((c) => simulate(participants, payments, c));
}

/** A circular chain: each bank owes the next more than it holds. Nothing settles one by one. Netting settles all. */
export const GRIDLOCK_DEMO = {
  participants: [
    { id: "BANK_A", opening: 10_000_00 },
    { id: "BANK_B", opening: 10_000_00 },
    { id: "BANK_C", opening: 10_000_00 },
    { id: "BANK_D", opening: 50_000_00 },
  ] as Participant[],
  payments: [
    { id: "p1", from: "BANK_A", to: "BANK_B", amount: 40_000_00, time: 9 },
    { id: "p2", from: "BANK_B", to: "BANK_C", amount: 40_000_00, time: 9 },
    { id: "p3", from: "BANK_C", to: "BANK_A", amount: 40_000_00, time: 9 },
    { id: "p4", from: "BANK_A", to: "BANK_D", amount: 5_000_00, time: 10 },
    { id: "p5", from: "BANK_D", to: "BANK_B", amount: 20_000_00, time: 11 },
  ] as SimPayment[],
};
