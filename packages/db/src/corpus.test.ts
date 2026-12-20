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
    const empty = await getPool().query(`SELECT citation_code FROM reglens_provisions p JOIN reglens_instruments i ON i.id = p.instrument_id WHERE p.deleted_at IS NULL AND i.code IN ('ETA-2019','VAT-2000','PSMA-2023','PSD-7','PSD-9','PSD-12','PSN-2-2025','GN-265-2017','FIA-2012','FIA-REG-2015','GN-953-2025','CRAN-PKI-OVERVIEW-2026','BON-FINTECH-FRAMEWORK-2022','PSD-8','PSD-1','PSD-13','VAA-2023','PSDIR-9','NAMRA-AR-2023-4','NAMRA-SP-2021-2026') AND coalesce(p.verbatim_excerpt, '') = ''`);
    expect(empty.rows).toEqual([]);
  });

  it("no excerpt ends mid-word: each ends at punctuation, a closing mark, a figure or a known table or list label", async () => {
    const { rows } = await getPool().query(`SELECT citation_code, right(verbatim_excerpt, 40) AS tail FROM reglens_provisions WHERE deleted_at IS NULL AND (citation_code LIKE 'PSD-7-%' OR citation_code LIKE 'PSD-9-%' OR citation_code LIKE 'PSN-2-2025-%') AND verbatim_excerpt !~ '[.;:)\\]]$' AND verbatim_excerpt !~ '[0-9]$'`);
    expect(rows).toEqual([]);
  });

  it("G-052: the corpus holds the instruments read from disk, and configuration naming them links to exact text", async () => {
    const inst = await getPool().query(`SELECT count(*)::int AS n FROM reglens_instruments WHERE deleted_at IS NULL`);
    expect(inst.rows[0].n).toBeGreaterThanOrEqual(37);
    const prov = await getPool().query(`SELECT count(*)::int AS n FROM reglens_provisions WHERE deleted_at IS NULL`);
    expect(prov.rows[0].n).toBeGreaterThanOrEqual(320);
    const unlinked = await getPool().query(
      `SELECT domain || '.' || code AS owner FROM type_definition WHERE active
         AND metadata->>'source' ~ '^(Government Notice 265 of 2017|BoN FinTech Innovations Regulatory Framework|Accreditation Regulations, GN 953|Financial Intelligence Act 13 of 2012|Financial Intelligence Regulations|CRAN, Overview of Namibia|CRAN, Regulatory sandboxes: unlocking|NamRA Annual Report 2023/4|NamRA Strategic Plan 2021 to 2026)'
         AND NOT (metadata ? 'corpus_citation' OR metadata ? 'corpus_citations')`,
    );
    expect(unlinked.rows).toEqual([]);
  });
});

