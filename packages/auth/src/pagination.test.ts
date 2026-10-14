import { describe, expect, it } from "vitest";
import { paginate } from "./pagination";

const rows = Array.from({ length: 250 }, (_, i) => ({ i }));

describe("list pagination", () => {
  it("caps a list at 200 and says there is more", () => {
    const r = paginate({ items: rows }, {}) as { items: unknown[]; total: number; has_more: boolean };
    expect(r.items).toHaveLength(200);
    expect(r.total).toBe(250);
    expect(r.has_more).toBe(true);
  });

  it("honours limit and offset", () => {
    const r = paginate({ items: rows }, { limit: "10", offset: "245" }) as { items: unknown[]; has_more: boolean; offset: number };
    expect(r.items).toHaveLength(5);
    expect(r.has_more).toBe(false);
    expect(r.offset).toBe(245);
  });

  it("refuses a limit above the maximum and ignores a bad one", () => {
    expect((paginate({ items: rows }, { limit: "9999" }) as { limit: number }).limit).toBe(200);
    expect((paginate({ items: rows }, { limit: "abc" }) as { limit: number }).limit).toBe(200);
  });

  it("leaves non-list bodies alone", () => {
    const one = { id: "x", tags: ["a"], other: ["b"] };
    expect(paginate(one, {})).toBe(one);
    expect(paginate({ id: "x" }, {})).toEqual({ id: "x" });
  });
});
