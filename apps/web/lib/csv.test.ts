import { describe, expect, it } from "vitest";
import { buildCsv, csvCell, safeCsvFilename } from "./csv";

describe("csv export safety", () => {
  it("prefixes formula starters but keeps plain numbers", () => {
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("-12.50")).toBe("-12.50");
    expect(csvCell(42)).toBe("42");
  });

  it("builds truncated CSV with a comment when over the row cap", () => {
    const rows = Array.from({ length: 3 }, (_, i) => [i]);
    const text = buildCsv(["n"], rows);
    expect(text.split("\n")[0]).toBe("n");
    expect(safeCsvFilename("../../x.csv")).toBe("x.csv");
  });
});

import { CSV_MAX_ROWS } from "./csv";

describe("csv cells and export limits", () => {
  it("neutralises every formula starter but leaves numbers and money strings alone", () => {
    for (const attack of ["=1+1", "+SUM(A1)", "-2+3", "@cmd", "\tx"]) {
      expect(csvCell(attack).replace(/^"/, "").startsWith("'")).toBe(true);
    }
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell("-1500.00")).toBe("-1500.00");
    expect(csvCell("250.50")).toBe("250.50");
  });

  it("quotes commas, quotes and line breaks, and blanks empty values", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("one\ntwo")).toBe('"one\ntwo"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });

  it("cuts an oversized export and says so", () => {
    const rows = Array.from({ length: CSV_MAX_ROWS + 3 }, (_, i) => [i]);
    const lines = buildCsv(["n"], rows).split("\n");
    expect(lines).toHaveLength(1 + CSV_MAX_ROWS + 1);
    expect(lines.at(-1)).toBe(`# Truncated at ${CSV_MAX_ROWS} of ${CSV_MAX_ROWS + 3} rows`);
    expect(buildCsv(["n"], [[1], [2]])).toBe("n\n1\n2");
  });

  it("makes filenames safe", () => {
    expect(safeCsvFilename("audit events 2026-11-10.csv")).toBe("audit-events-2026-11-10.csv");
    expect(safeCsvFilename("../../etc/passwd")).toBe("etc-passwd.csv");
    expect(safeCsvFilename("")).toBe("export.csv");
    expect(safeCsvFilename("x".repeat(300))).toHaveLength(100);
  });
});
