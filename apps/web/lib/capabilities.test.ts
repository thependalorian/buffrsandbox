import { describe, expect, it } from "vitest";
import { capabilitiesForPersona, visibleNavigation, type Capability } from "./capabilities";

describe("visibleNavigation", () => {
  const items = [
    { label: "Home", href: "/" },
    { label: "Experiments", href: "/app/experiments", required: ["experiment.read"] as const },
    { label: "Ops", href: "/ops", required: ["platform.ops.read"] as const },
  ];

  it("shows items with no required capability", () => {
    const caps = new Set<Capability>();
    const out = visibleNavigation(items, caps);
    expect(out.map((i) => i.label)).toEqual(["Home"]);
  });

  it("shows items whose required capabilities are present", () => {
    const caps = capabilitiesForPersona("OPERATOR");
    const out = visibleNavigation(items, caps);
    expect(out.map((i) => i.label)).toEqual(["Home", "Experiments", "Ops"]);
  });

  it("hides items missing a required capability", () => {
    const caps = capabilitiesForPersona("INNOVATOR");
    const out = visibleNavigation(items, caps);
    expect(out.map((i) => i.label)).toEqual(["Home", "Experiments"]);
  });
});