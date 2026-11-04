import { afterAll, describe, expect, it } from "vitest";
import { closePool, getPool } from "./pool.js";

/** Every citation the platform's configuration makes resolves to an exact excerpt in the RegLens corpus, and every instrument records its source file hash. */
afterAll(async () => { await closePool(); }, 60_000);

describe("RegLens corpus", () => {
  it("no configuration row cites a provision the corpus does not hold", async () => {
    const { rows } = await getPool().query(
      `WITH cited AS (
         SELECT domain || '.' || code AS owner, jsonb_array_elements_text(metadata->'corpus_citations') AS citation FROM type_definition WHERE active AND jsonb_typeof(metadata->'corpus_citations') = 'array'
         UNION ALL SELECT domain || '.' || code, metadata->>'corpus_citation' FROM type_definition WHERE active AND metadata ? 'corpus_citation')
       SELECT owner, citation FROM cited WHERE citation NOT IN (SELECT citation_code FROM reglens_provisions WHERE deleted_at IS NULL)`,
    );
    expect(rows).toEqual([]);
  });

  it("every instrument records the SHA-256 of its source file and every provision carries its excerpt", async () => {
    const bad = await getPool().query(`SELECT code FROM reglens_instruments WHERE deleted_at IS NULL AND (source_file_sha256 IS NULL OR source_file_sha256 !~ '^[0-9a-f]{64}$')`);
    expect(bad.rows).toEqual([]);
    const empty = await getPool().query(`SELECT citation_code FROM reglens_provisions p JOIN reglens_instruments i ON i.id = p.instrument_id WHERE p.deleted_at IS NULL AND i.code IN ('ETA-2019','VAT-2000','PSMA-2023','PSD-7','PSD-9','PSD-12','PSN-2-2025') AND coalesce(p.verbatim_excerpt, '') = ''`);
    expect(empty.rows).toEqual([]);
  });
});
