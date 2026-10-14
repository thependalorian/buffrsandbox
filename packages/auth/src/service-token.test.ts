import { describe, expect, it } from "vitest";
import { isServiceCall, serviceAuthHeaders } from "./service-token.js";

describe("service token", () => {
  it("attaches the header only when a token is configured", () => {
    expect(serviceAuthHeaders({})).toEqual({});
    expect(serviceAuthHeaders({ SANDBOX_SERVICE_TOKEN: "t0ken" })).toEqual({ "x-service-token": "t0ken" });
  });
  it("accepts the exact token and nothing else", () => {
    const env = { SANDBOX_SERVICE_TOKEN: "t0ken" };
    expect(isServiceCall({ "x-service-token": "t0ken" }, env)).toBe(true);
    expect(isServiceCall({ "x-service-token": "t0kex" }, env)).toBe(false);
    expect(isServiceCall({ "x-service-token": "t0ken-longer" }, env)).toBe(false);
    expect(isServiceCall({}, env)).toBe(false);
  });
  it("refuses every call when no token is configured, even an empty one", () => {
    expect(isServiceCall({ "x-service-token": "" }, {})).toBe(false);
    expect(isServiceCall({ "x-service-token": "anything" }, {})).toBe(false);
    expect(isServiceCall({ "x-service-token": "" }, { SANDBOX_SERVICE_TOKEN: "" })).toBe(false);
  });
});
