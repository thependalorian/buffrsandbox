// Generates the migration that loads the 2023 census geography (14 regions, 121 constituencies) into geo_units for the platform
// operator organisation, and records the dataset and its sources. The data file and its manifest are copied from the national
// statistics reference work and kept under db/reference/nsa; this script only reads them.
// Usage: node scripts/generate-geo-migration.mjs 0125 > db/migrations/0125_nsa_census_geography.sql  (header text is the caller's)
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const dir = new URL("../db/reference/nsa/", import.meta.url);
const geo = JSON.parse(readFileSync(new URL("2023-census-geo.json", dir), "utf8"));
const manifest = JSON.parse(readFileSync(new URL("MANIFEST.json", dir), "utf8"));
const ORG = "a0000000-0000-4000-8000-000000000001";
const uuid = (s) => { const h = createHash("md5").update(s).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`; };
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

const regions = geo.regions;
const constituencies = regions.flatMap((r) => r.constituencies);
if (regions.length !== manifest.expectedCounts.regions || constituencies.length !== manifest.expectedCounts.constituencies) throw new Error("dataset counts differ from its manifest");
const total = regions.reduce((n, r) => n + r.population2023, 0);
if (total !== geo.nationalPopulation2023 || constituencies.reduce((n, c) => n + c.population2023, 0) !== total) throw new Error("populations do not add up to the national total");

const out = [];
out.push(`INSERT INTO geo_units (id, org_id, unit_type_code, code, name, parent_id, census_year, population) VALUES`);
out.push(regions.map((r) => `    (${q(uuid("geo:REGION:" + r.code))}, ${q(ORG)}, 'REGION', ${q(r.code)}, ${q(r.name)}, NULL, 2023, ${r.population2023})`).join(",\n"));
out.push(`ON CONFLICT DO NOTHING;`);
out.push(`INSERT INTO geo_units (id, org_id, unit_type_code, code, name, parent_id, census_year, population) VALUES`);
out.push(constituencies.map((c) => `    (${q(uuid("geo:CONSTITUENCY:" + c.code))}, ${q(ORG)}, 'CONSTITUENCY', ${q(c.code)}, ${q(c.name)}, ${q(uuid("geo:REGION:" + c.regionCode))}, 2023, ${c.population2023})`).join(",\n"));
out.push(`ON CONFLICT DO NOTHING;`);
const meta = { version: geo.version, census_vintage: geo.censusVintage, national_population: geo.nationalPopulation2023, counts: manifest.actualCounts, legal_basis: manifest.legalBasis, sources: manifest.sources, known_discrepancy: manifest.knownDiscrepancy, national_totals: geo.nationalTotals };
out.push(`INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES`);
out.push(`    (${q(uuid("geo_dataset:" + geo.version))}, 'geo_dataset', ${q(geo.version)}, '2023 Population and Housing Census geography', 1, true, ${q(JSON.stringify(meta))}::jsonb)`);
out.push(`ON CONFLICT (domain, code) DO NOTHING;`);
console.log(out.join("\n"));
