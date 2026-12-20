/** Rows past this count are cut and a final comment line says so, so an export is never silently partial. */
export const CSV_MAX_ROWS = 50_000;

const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

/**
 * One CSV cell. Text that a spreadsheet would run as a formula (leading = + - @ tab or CR) gets a leading
 * apostrophe so it stays text. Real numbers and plain numeric strings (money arrives as strings) are left alone.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  const isNumber = typeof value === "number" || typeof value === "bigint";
  if (!isNumber && FORMULA_START.test(s) && !PLAIN_NUMBER.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const kept = rows.slice(0, CSV_MAX_ROWS);
  const lines = [headers, ...kept].map((row) => row.map(csvCell).join(","));
  if (rows.length > CSV_MAX_ROWS) lines.push(`# Truncated at ${CSV_MAX_ROWS} of ${rows.length} rows`);
  return lines.join("\n");
}

/** A filename safe on every platform: letters, digits, dot, dash and underscore, ending in .csv, at most 100 characters. */
export function safeCsvFilename(name: string): string {
  const base = name.replace(/\.csv$/i, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "").slice(0, 96);
  return `${base || "export"}.csv`;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>,
) {
  const blob = new Blob([buildCsv(headers, rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeCsvFilename(filename);
  link.click();
  URL.revokeObjectURL(url);
}
