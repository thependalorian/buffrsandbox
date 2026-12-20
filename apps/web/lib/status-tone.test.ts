import { describe, expect, it } from "vitest";
import { statusTone } from "./status-tone";

describe("statusTone", () => {
  it("reads whole words, so a negated status is never good", () => {
    for (const s of ["INACTIVE", "UNAUTHORIZED", "NOT_APPROVED", "NOT ACTIVE", "DISAPPROVED", "UNVERIFIED", "NON_READY"]) {
      expect(statusTone(s), s).toBe("bad");
    }
  });
  it("keeps the established good, warning and bad states", () => {
    expect(statusTone("ACTIVE")).toBe("ok");
    expect(statusTone("AUTHORIZED")).toBe("ok");
    expect(statusTone("READY")).toBe("ok");
    expect(statusTone("UNDER_REVIEW")).toBe("warn");
    expect(statusTone("PROVISIONING")).toBe("warn");
    expect(statusTone("REVOKED")).toBe("bad");
    expect(statusTone("SUSPENDED")).toBe("bad");
  });
  it("leaves unknown and empty statuses neutral", () => {
    expect(statusTone("SETTLED")).toBe("neutral");
    expect(statusTone("")).toBe("neutral");
  });
});
