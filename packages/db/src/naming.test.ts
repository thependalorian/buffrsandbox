import { afterAll, describe, expect, it } from "vitest";
import { closePool, getPool } from "./pool.js";

/** Name by capability (G-026): nothing live is named after the document, product or source system it came from. */
afterAll(async () => { await closePool(); }, 60_000);

describe("source-shaped names", () => {
  it("no active configuration domain carries a product or source-system prefix", async () => {
    const { rows } = await getPool().query(`SELECT DISTINCT domain FROM type_definition WHERE active = true AND domain ~* '^(buffr_|ob_|pol_)|^break_glass_'`);
    expect(rows.map((r) => r.domain)).toEqual([]);
  });

  it("no active configuration code names a determination, standard or notice by number, except in the registry of sources", async () => {
    const { rows } = await getPool().query(`SELECT domain || '.' || code AS name FROM type_definition WHERE active = true AND code ~* '^(psd|iso|gn)[0-9]' AND domain <> 'economics_standard_source'`);
    expect(rows.map((r) => r.name)).toEqual([]);
  });

  it("no table or column is named after a statute or standard (conformance_provenance_named_codes)", async () => {
    const { rows } = await getPool().query(`SELECT * FROM conformance_provenance_named_codes`);
    expect(rows).toEqual([]);
  });
});
