import { afterEach, describe, expect, it } from "vitest";
import { roleViolation } from "./index.js";

const REVIEW_ROLES = ["REGULATOR", "PLATFORM_ADMIN"];
const DECK_ROLES = ["REGULATOR", "PLATFORM_ADMIN", "BANK_OPS"];
const SEND_ROLES = ["PLATFORM_ADMIN"];
const session = (role: string) => ({ "x-auth-trust-mode": "session", "x-member-role": role });

afterEach(() => {
  delete process.env.SANDBOX_ALLOW_HEADER_TRUST;
});

describe("roleViolation on the exposed-service route role lists", () => {
  it("lets a verified session with a listed role through", () => {
    expect(roleViolation(session("REGULATOR"), REVIEW_ROLES)).toBeNull();
    expect(roleViolation(session("BANK_OPS"), DECK_ROLES)).toBeNull();
    expect(roleViolation(session("PLATFORM_ADMIN"), SEND_ROLES)).toBeNull();
  });
  it("refuses a verified session with the wrong role", () => {
    expect(roleViolation(session("INNOVATOR_USER"), REVIEW_ROLES)).toMatchObject({ error: "role_not_permitted" });
    expect(roleViolation(session("INNOVATOR_USER"), DECK_ROLES)).toMatchObject({ error: "role_not_permitted" });
    expect(roleViolation(session("REGULATOR"), SEND_ROLES)).toMatchObject({ error: "role_not_permitted" });
  });
  it("refuses a header-identified caller when header trust is off", () => {
    expect(roleViolation({ "x-auth-trust-mode": "header", "x-member-role": "PLATFORM_ADMIN" }, SEND_ROLES)).not.toBeNull();
    expect(roleViolation({}, REVIEW_ROLES)).not.toBeNull();
  });
});
