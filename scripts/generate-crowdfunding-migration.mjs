// Prints the SQL that loads the crowdfunding and P2P corpus rows (two instruments and their cited provisions) into reglens_instruments and
// reglens_provisions. Every excerpt is cut from docs/reference/NAMFISA.md (verbatim extracts) by two anchor phrases; the script fails if an
// anchor is missing, so no excerpt can drift from the source. PDF sha256 still comes from docs/reference/sources/. Whitespace is collapsed.
// Usage: node scripts/generate-crowdfunding-migration.mjs > fragment.sql
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const dir = new URL("../docs/reference/sources/", import.meta.url);
const namfisaPack = new URL("../docs/reference/NAMFISA.md", import.meta.url);
// Prefer authority pack (verbatim extracts); .txt files remain on disk as fallback copies of record
const text = (_f) => readFileSync(namfisaPack, "utf8").replace(/\s+/g, " ");
const sha = (f) => createHash("sha256").update(readFileSync(new URL(f, dir))).digest("hex");
const ORG = "a0000000-0000-4000-8000-000000000001";
const uuid = (s) => { const h = createHash("md5").update(s).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`; };
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

const CFG = "Crowdfunding-Guidelines-12Dec-2025.pdf";
const GN2 = "Sandbox-Cohort-2_Process_CF_P2P_12Dec-2025.pdf";
const instruments = [
  { code: "NAMFISA-CF-GUIDELINES-2025", file: CFG, title: "NAMFISA Regulatory Sandbox Crowdfunding Guidelines", effective: "2025-11-28", note: "Provision numbers are those of the Guidelines. Not gazetted: effective 28 November 2025 for crowdfunding platform operators admitted to the Regulatory Sandbox." },
  { code: "NAMFISA-SANDBOX-CF-P2P-GN", file: GN2, title: "NAMFISA Regulatory Sandbox Guidance Note: Crowdfunding (CF) and Peer-to-Peer (P2P) Lending", effective: "2025-11-28", note: "Section numbers are those of the Guidance Note." },
];
// [instrument, citation code, provision ref, summary, start anchor, end anchor]
const P = [
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p5", "5", "Eligibility of a crowdfunding platform operator: a company limited by shares with liquid assets for three months of operating expenses.", "5. An applicant shall be eligible", "operating expenses"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p6", "6", "Key personnel: understanding of crowdfunding or three years of relevant experience, and fit and proper.", "6. An applicant seeking admission", "Annexure 3"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p8", "8", "A platform operator may not cease operating without thirty days' written notice to NAMFISA.", "8. A crowdfunding platform operator shall not cease", "orderly cessation of business of the crowdfunding platform operator"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p10-1", "10(1)", "A juristic person incorporated in Namibia may raise funds through a platform.", "(1) A juristic person incorporated in Namibia", "investment instrument"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p10-2", "10(2)", "Start-ups younger than one year need enhanced due diligence and an accredited incubator or accelerator.", "(2) Despite sub -provision (1)", "incubators or accelerators"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p10-3", "10(3)", "Annual cap per issuer: N$10 million, N$1 million for a start-up.", "(3) The aggregate amount", "for a start -up"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p10-4", "10(4)", "An operator may ask NAMFISA for a no-objection letter to exceed the cap.", "(4) A crowdfunding platform operator may request", "given duration"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p10-9", "10(9)", "Prohibited issuers: listed companies and subsidiaries, poor governance, statutory and government bodies, associations.", "(9) The entities listed below are prohibited", "Prohibited issuers"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p11", "11", "Investor limits: sophisticated and high net worth investors up to ten percent of net worth; retail investors the lesser of ten percent of net worth or N$100,000 a year.", "11. Investors", "N$100,000 annually"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p13-1", "13(1)", "The offering document goes to NAMFISA at least forty-eight hours before publication.", "13. Offering Document (1)", "prior to publication"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p13-3", "13(3)", "The offering document is available to investors at least fourteen days before the offer period starts.", "(3) The crowdfunding platform operator shall make available", "commencement of the offer period"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p15", "15", "A funding round lasts at most sixty days, extendable by thirty with NAMFISA approval.", "15. The duration of a funding round", "approval of NAMFISA"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p16", "16", "The issuer discloses the offer period and the threshold amount for a successful offer.", "16. The issuer shall determine and disclose", "successful offer"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p18", "18", "A failed offer is withdrawn and investors are refunded within forty-eight hours at the issuer's cost.", "18. Where an issuer is unable to meet", "borne by the issuer"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p20", "20", "After a withdrawal an issuer may not start a fresh offering for ninety days.", "20. Where an offer is withdrawn", "after the said withdrawal"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p21", "21", "Funds of a successful offer reach the issuer within five business days after the close.", "21. Where the crowdfunding transaction is successful", "after the close of the offer"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p22", "22", "A contractual cooling-off period of forty-eight hours from subscription, ending at the close of the offer.", "22. The crowdfunding offer by the issuer", "after the close of the offer period"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p28", "28", "A platform operator may not give investment advice, handle investor funds, or promise a return or an outcome.", "28. (1) A crowdfunding platform operator is prohibited from", "outcome of the offer to the issuer"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p29", "29", "An issuer may not host an offer on several platforms, issue more than one instrument in an offering, or give another investor better terms around the offering.", "29. An issuer shall not", "successful crowdfunding offering"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p35", "35", "Every investor affirms a risk acknowledgement form before the offer is accepted.", "35. (1) A crowdfunding platform operator shall require each investor", "has been provided with the required disclosures for the offer"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p37", "37", "The operator decides on a complete offering document within ninety days and sends NAMFISA its due diligence report three weeks before launch.", "37. A crowdfunding platform operator shall within 90 days", "launch of an offer by the crowdfunding platform operator"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p42", "42", "A post-offer inspection within three months, reported to NAMFISA within two weeks.", "42. A crowdfunding platform operator shall conduct a post -offer inspection", "completion of the inspection"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p43", "43", "A custodian holds funds in a separate trust account for each funding round.", "43. (1) A crowdfunding platform operator shall appoint a custodian", "licensed by the Bank of Namibia"],
  ["NAMFISA-CF-GUIDELINES-2025", "CFG-2025-p46-5", "46(5)", "Records are kept for at least seven years.", "(5) All records shall be kept", "lodged in the portal"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s4", "4", "Frameworks: the Crowdfunding Guidelines for platform operators and users; the Usury Act, the Microlending Act and subordinate legislation for P2P lending platforms.", "4. Framework Participants in this cohort", "new law"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s6", "6", "Participants report data breaches within 72 hours and obtain written consumer consent before participation begins.", "Maintain adequate data security controls", "commencement of participation"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s7-fee", "7 (Stage 1)", "A non-refundable application fee of N$500.", "Proof that the associated non-refundable application fee", "Application Form"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s7-pillar5", "7 (Stage 2)", "Financial soundness: sufficient capital for operating expenses and consumer obligations for at least three months.", "Sufficient capital to meet operational expenses", "at least 3 months"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s7-period", "7 (Stage 3)", "The testing period is agreed beforehand and is not longer than two years.", "the testing period is agreed upon with the Participant beforehand", "two years"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s7-consent", "7 (Stage 3)", "Consumers are told they are in a sandbox test and sign a consent letter before the loan agreement.", "5. Full and clear disclosures", "consent letter"],
  ["NAMFISA-SANDBOX-CF-P2P-GN", "CFP2PGN-2025-s8", "8", "Quarterly financial reports, immediate reporting of material breaches, records for five years after exit, inspections.", "Submit quarterly reports covering their financial performance", "at any reasonable time"],
];

const out = [];
const instRows = [];
const sources = Object.fromEntries(instruments.map((i) => [i.code, { ...i, body: text(i.file) }]));
for (const i of instruments) {
  instRows.push(`    (${q(uuid("inst:" + i.code))}, ${q(ORG)}, ${q(i.code)}, ${q(i.title)}, 'NAMFISA', 'GUIDANCE', NULL, ${q(i.effective)}, true, ${q(sha(i.file))}, ${q(i.note)})`);
}
out.push("INSERT INTO reglens_instruments (id, org_id, code, title, issuer_code, instrument_type_code, gazette_reference, effective_date, in_force, source_file_sha256, note) VALUES");
out.push(instRows.join(",\n") + "\nON CONFLICT DO NOTHING;");
const problems = [];
const provRows = P.map(([inst, cite, ref, summary, a, b]) => {
  const body = sources[inst].body;
  const s = body.indexOf(a);
  if (s < 0) { problems.push(`start anchor not found for ${cite}: ${a}`); return ""; }
  const e = body.indexOf(b, s);
  if (e < 0) { problems.push(`end anchor not found for ${cite}: ${b}`); return ""; }
  const excerpt = body.slice(s, e + b.length).trim();
  if (excerpt.length > 1500) { problems.push(`excerpt for ${cite} is ${excerpt.length} characters; tighten the anchors`); return ""; }
  return `    (${q(uuid("prov:" + cite))}, ${q(ORG)}, (SELECT id FROM reglens_instruments WHERE org_id = ${q(ORG)} AND code = ${q(inst)}), ${q(cite)}, ${q(ref)}, ${q(summary)}, ${q(excerpt)})`;
});
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
out.push("INSERT INTO reglens_provisions (id, org_id, instrument_id, citation_code, provision_ref, summary, verbatim_excerpt) VALUES");
out.push(provRows.join(",\n") + "\nON CONFLICT DO NOTHING;");
console.log(out.join("\n"));
