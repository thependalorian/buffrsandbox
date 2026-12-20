import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./safe-return";

describe("safeReturnPath", () => {
  it("allows relative console paths", () => {
    expect(safeReturnPath("/lifecycle", "/")).toBe("/lifecycle");
    expect(safeReturnPath("/workspaces/abc?tab=ide", "/")).toBe("/workspaces/abc?tab=ide");
  });

  it("refuses open redirects and schemes", () => {
    expect(safeReturnPath("https://evil.example", "/")).toBe("/");
    expect(safeReturnPath("//evil.example", "/")).toBe("/");
    expect(safeReturnPath("javascript:alert(1)", "/")).toBe("/");
    expect(safeReturnPath(null, "/apply")).toBe("/apply");
  });
});
