// Authored table and column descriptions (gap G-027). Source files: db/descriptions/tables.txt and columns.txt,
// one "<name> :: <sentence>" per line. A *_status_log table is the same kind of thing everywhere, so its sentence
// comes from one rule; every other table and every column that is not self-evident is written by hand.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (f) => new Map(fs.readFileSync(path.join(root, "db/descriptions", f), "utf8").split("\n").filter(Boolean).map((l) => {
  const i = l.indexOf(" :: ");
  return [l.slice(0, i), l.slice(i + 4)];
}));

export const tableTexts = read("tables.txt");
export const columnTexts = read("columns.txt");

const LOG_PARENT = { ob_payment_order_status_log: "payment order", ob_payment_quote_status_log: "payment quote" };
const WORDS = { atm: "ATM", api: "API", dlt: "DLT", ml: "ML", fmi: "FMI", ips: "IPS", niss: "NISS", sadc: "SADC", rtgs: "RTGS", usf: "USF",
  nprs: "NPRS", nps: "NPS", mfa: "MFA", gfin: "GFIN", str: "STR", namqr: "NAMQR", oauth: "OAuth", fi: "financial intelligence", ob: "open banking",
  id: "ID", reglens: "RegLens", mou: "MOU", csp: "CSP", cop: "CoP", cof: "CoF" };

export function tableSentence(t) {
  if (tableTexts.has(t)) return tableTexts.get(t);
  if (t.endsWith("_status_log")) {
    const parent = LOG_PARENT[t] || t.replace(/_status_log$/, "").split("_").map((w) => WORDS[w] || w).join(" ");
    return `Append-only status history for each ${parent}: one row per change with the old and new status, the reason, who made it and when.`;
  }
  return null;
}

export const authoredColumn = (t, c) => columnTexts.get(`${t}.${c}`) ?? null;
