import { describe, expect, it } from "vitest";
import { isActiveRoute } from "./nav-active";

describe("isActiveRoute", () => {
  it("matches the route itself and routes below it", () => {
    expect(isActiveRoute("/nps", "/nps")).toBe(true);
    expect(isActiveRoute("/workspaces/abc", "/workspaces")).toBe(true);
    expect(isActiveRoute("/", "/")).toBe(true);
  });
  it("does not match a route that only shares a prefix", () => {
    expect(isActiveRoute("/nps-roadmap", "/nps")).toBe(false);
    expect(isActiveRoute("/tpp-registry", "/tpp")).toBe(false);
    expect(isActiveRoute("/apply", "/")).toBe(false);
  });
});
