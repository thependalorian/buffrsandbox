import { describe, expect, it } from "vitest";
import { compare, GRIDLOCK_DEMO, offsetSubset, simulate, validateScenario } from "./liquidity.js";

const { participants, payments } = GRIDLOCK_DEMO;
const total = (b: Record<string, number>) => Object.values(b).reduce((a, c) => a + c, 0);

describe("gridlock", () => {
  it("leaves a circular chain unsettled without offsetting and flags the gridlock", () => {
    const r = simulate(participants, payments, { algorithm: "FIFO", offset: false });
    expect(r.gridlockDetected).toBe(true);
    expect(r.outcomes.find((o) => o.id === "p1")?.settled).toBe(false);
  });
  it("settles the chain with multilateral offsetting", () => {
    const r = simulate(participants, payments, { algorithm: "FIFO", offset: true });
    expect(["p1", "p2", "p3"].every((id) => r.outcomes.find((o) => o.id === id)?.viaOffset)).toBe(true);
    expect(r.unsettledCount).toBe(0);
  });
});

describe("conservation and bounds", () => {
  it("never creates or destroys money, in any configuration", () => {
    for (const r of compare(participants, payments)) {
      expect(total(r.endBalances)).toBe(total(Object.fromEntries(participants.map((p) => [p.id, p.opening]))));
    }
  });
  it("never lets a payer fall below balance plus credit", () => {
    for (const r of compare(participants, payments)) {
      for (const p of participants) expect(r.endBalances[p.id]).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("queue discipline", () => {
  const ps = [{ id: "A", opening: 100 }, { id: "B", opening: 0 }, { id: "C", opening: 0 }];
  const pay = [
    { id: "big", from: "A", to: "B", amount: 500, time: 1 },
    { id: "small", from: "A", to: "C", amount: 50, time: 1 },
  ];
  it("FIFO holds a small payment behind a large one, bypass releases it", () => {
    expect(simulate(ps, pay, { algorithm: "FIFO", offset: false }).outcomes.find((o) => o.id === "small")?.settled).toBe(false);
    expect(simulate(ps, pay, { algorithm: "BYPASS", offset: false }).outcomes.find((o) => o.id === "small")?.settled).toBe(true);
  });
  it("credit lets a payer settle past its balance", () => {
    const r = simulate([{ id: "A", opening: 0, credit: 500 }, { id: "B", opening: 0 }], [{ id: "x", from: "A", to: "B", amount: 400, time: 1 }], { algorithm: "FIFO", offset: false });
    expect(r.settledCount).toBe(1);
    expect(r.peakLiquidityUse.A).toBe(400);
  });
});

describe("offsetSubset", () => {
  it("returns nothing when no subset is feasible", () => {
    expect(offsetSubset([{ id: "x", from: "A", to: "B", amount: 10, time: 0 }], { A: 0, B: 0 }, {})).toEqual([]);
  });
});

describe("validateScenario", () => {
  it("rejects bad input", () => {
    expect(validateScenario([{ id: "A", opening: 1.5 }, { id: "B", opening: 0 }], payments)).toBe("opening_must_be_a_non_negative_integer_in_cents");
    expect(validateScenario(participants, [{ id: "z", from: "BANK_A", to: "NOBODY", amount: 1, time: 0 }])).toBe("payment_participants_must_be_two_known_participants");
    expect(validateScenario(participants, payments)).toBeNull();
  });
});
