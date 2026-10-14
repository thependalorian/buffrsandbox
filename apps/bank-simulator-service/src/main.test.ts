import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPool } from "@buffrsandbox/db";
import { AppController } from "./main.js";

// M91 priority: payment idempotency is one of the sandbox's highest-risk
// paths. Runs against the real Postgres in docker-compose.yml (port 5544) —
// this logic (row-locking, balance checks, idempotency-key replay including
// the concurrent 23505-race branch) is not meaningfully testable with mocks.

const ORG_ID = "test-org-bank-sim";
const INSTITUTION = "TEST_BANK";

function fakeRes() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return { json: (b: unknown) => (res.body = b) };
    },
  };
  return res;
}

async function seedAccount(balance: number) {
  const pool = getPool();
  const customerId = randomUUID();
  const accountId = randomUUID();
  await pool.query(
    `INSERT INTO synthetic_customers (id, org_id, institution_code, external_ref, display_name)
     VALUES ($1, $2, $3, $4, $5)`,
    [customerId, ORG_ID, INSTITUTION, `ext-${customerId}`, "Test Customer"],
  );
  await pool.query(
    `INSERT INTO bank_accounts (id, org_id, institution_code, customer_id, account_number_masked, currency_code, balance, status)
     VALUES ($1, $2, $3, $4, $5, 'NAD', $6, 'ACTIVE')`,
    [accountId, ORG_ID, INSTITUTION, customerId, "****1234", balance],
  );
  return accountId;
}

describe("bank-simulator-service initiatePayment (real Postgres)", () => {
  const pool = getPool();

  beforeAll(async () => {
    await pool.query(`SELECT 1`);
  });

  afterAll(async () => {
    await pool.query(
      `DELETE FROM transaction_status_log WHERE org_id = $1`,
      [ORG_ID],
    );
    await pool.query(`DELETE FROM transactions WHERE org_id = $1`, [ORG_ID]);
    await pool.query(
      `DELETE FROM bank_payment_idempotency WHERE org_id = $1`,
      [ORG_ID],
    );
    await pool.query(`DELETE FROM bank_accounts WHERE org_id = $1`, [ORG_ID]);
    await pool.query(
      `DELETE FROM synthetic_customers WHERE org_id = $1`,
      [ORG_ID],
    );
    await pool.end();
  });

  it("debits the account and books a transaction on a normal payment", async () => {
    const accountId = await seedAccount(1000);
    const controller = new AppController();
    const res = fakeRes();

    await controller.initiatePayment(
      INSTITUTION,
      {
        account_id: accountId,
        amount: 100,
        creditor_name: "Jane Doe",
      },
      ORG_ID,
      undefined,
      res as never,
    );

    expect(res.statusCode).toBe(201);
    const body = res.body as { balance_after: number; status: string };
    expect(body.status).toBe("ACCEPTED");
    expect(body.balance_after).toBe(900);

    const { rows } = await pool.query(
      `SELECT balance FROM bank_accounts WHERE id = $1`,
      [accountId],
    );
    expect(Number(rows[0].balance)).toBe(900);
  });

  it("rejects a payment that exceeds the account balance without debiting it", async () => {
    const accountId = await seedAccount(50);
    const controller = new AppController();
    const res = fakeRes();

    await controller.initiatePayment(
      INSTITUTION,
      {
        account_id: accountId,
        amount: 100,
        creditor_name: "Jane Doe",
      },
      ORG_ID,
      undefined,
      res as never,
    );

    expect(res.statusCode).toBe(422);
    expect((res.body as { error: string }).error).toBe("insufficient_funds");

    const { rows } = await pool.query(
      `SELECT balance FROM bank_accounts WHERE id = $1`,
      [accountId],
    );
    expect(Number(rows[0].balance)).toBe(50);
  });

  it("replays the cached response for a repeated idempotency key instead of double-debiting", async () => {
    const accountId = await seedAccount(1000);
    const idempotencyKey = randomUUID();
    const controller = new AppController();

    const res1 = fakeRes();
    await controller.initiatePayment(
      INSTITUTION,
      {
        account_id: accountId,
        amount: 100,
        creditor_name: "Jane Doe",
        idempotency_key: idempotencyKey,
      },
      ORG_ID,
      undefined,
      res1 as never,
    );
    expect(res1.statusCode).toBe(201);

    const res2 = fakeRes();
    await controller.initiatePayment(
      INSTITUTION,
      {
        account_id: accountId,
        amount: 100,
        creditor_name: "Jane Doe",
        idempotency_key: idempotencyKey,
      },
      ORG_ID,
      undefined,
      res2 as never,
    );
    expect(res2.statusCode).toBe(201);
    expect((res2.body as { replayed: boolean }).replayed).toBe(true);
    expect((res2.body as { transaction_id: string }).transaction_id).toBe(
      (res1.body as { transaction_id: string }).transaction_id,
    );

    const { rows } = await pool.query(
      `SELECT balance FROM bank_accounts WHERE id = $1`,
      [accountId],
    );
    // Only the first call should have debited — the replay must not double-charge.
    expect(Number(rows[0].balance)).toBe(900);
  });

  it("races two concurrent requests with the same idempotency key without double-debiting", async () => {
    const accountId = await seedAccount(1000);
    const idempotencyKey = randomUUID();
    const controllerA = new AppController();
    const controllerB = new AppController();
    const resA = fakeRes();
    const resB = fakeRes();

    await Promise.all([
      controllerA.initiatePayment(
        INSTITUTION,
        {
          account_id: accountId,
          amount: 100,
          creditor_name: "Jane Doe",
          idempotency_key: idempotencyKey,
        },
        ORG_ID,
        undefined,
        resA as never,
      ),
      controllerB.initiatePayment(
        INSTITUTION,
        {
          account_id: accountId,
          amount: 100,
          creditor_name: "Jane Doe",
          idempotency_key: idempotencyKey,
        },
        ORG_ID,
        undefined,
        resB as never,
      ),
    ]);

    expect([resA.statusCode, resB.statusCode]).toEqual([201, 201]);
    const replayedCount = [resA, resB].filter(
      (r) => (r.body as { replayed?: boolean }).replayed,
    ).length;
    expect(replayedCount).toBe(1);

    const { rows } = await pool.query(
      `SELECT balance FROM bank_accounts WHERE id = $1`,
      [accountId],
    );
    expect(Number(rows[0].balance)).toBe(900);
  });
});
