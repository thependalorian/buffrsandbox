---
status: audit
owner: Platform lead
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Duplication register

Command: `npx jscpd --threshold 1 --reporters json` (config `.jscpd.json`: min 15 lines, min 50 tokens, `apps` and `packages`, tests, migrations, JSON and build output excluded).
Run: 2026-10-14T02:36Z at commit 3e218b6 plus working tree. Tool: jscpd 4.0.5.
Raw count: 14 clones, 298 duplicated lines, 0.85% of 35,211 lines in 213 files (threshold 1%, passes).
Gap: G-022. Owner for every row: Platform lead. Extraction rule: the third occurrence of the same capability is extracted; a pair stays until a third appears, unless the code is security-relevant.

| Clone | Files | Capability | Extract? | Reason | Owner |
|---|---|---|---|---|---|
| 1 | pki-service/src/main.ts 1-16, tokenisation-sandbox-service/src/main.ts 1-10 | service bootstrap imports and header | Yes with 4, 6, 8, 13 | Same bootstrap in 5 services (rule of three met); a `bootstrapService()` in `@buffrsandbox/auth` or observability | Platform lead |
| 2 | open-banking-service 49-83, pis-service 227-260 | regulatory-status check and consent introspection call | Yes with 7, 10, 14 | Bearer-token introspection appears in ais, cof, cop, pis | Platform lead |
| 3 | open-banking-service 214-232, workspace-service 198-216 | cross-service evidence check over HTTP | No (pair) | Two occurrences, different upstreams; revisit at a third | Platform lead |
| 4 | open-banking-service 422-437 and 402-417 | evidence check, in-file repeat | Yes, local | Fold into one helper in the same file | Platform lead |
| 5 | marketing/components/BrandLogo.tsx, web/components/BrandLogo.tsx | brand logo component | Yes | Two apps, one brand; becomes `@buffrsandbox/ui` (G-009) | Frontend owner |
| 6 | esignature-service 1-18, tokenisation-sandbox-service 1-10 | service bootstrap | Yes, see 1 | | Platform lead |
| 7 | cop-service 25-46, pis-service 57-78 | bearer-token introspection | Yes, see 2 | Security-relevant, one place to fix | Platform lead |
| 8 | consent-manager-service 1-19, pki-service 1-10 | service bootstrap | Yes, see 1 | | Platform lead |
| 9 | consent-manager-service 43-63, digital-id-service 43-63 | audit event helper | Yes | Two copies of the audit-service call (the same helper is inlined elsewhere, G-022); `@buffrsandbox/audit` | Platform lead |
| 10 | cof-service 15-49, cop-service 16-50 | bearer-token introspection | Yes, see 2 | | Platform lead |
| 11 | bank-simulator-service 391-411 and 293-313 | account lookup with fault scenario, in-file | Yes, local | One private method | Platform lead |
| 12 | bank-simulator-service 475-490 and 314-426 | account lookup, in-file | Yes, local | Same method as 11 | Platform lead |
| 13 | atm-service 1-16, infrastructure-service 1-16 | service bootstrap | Yes, see 1 | | Platform lead |
| 14 | ais-service 16-50, cop-service 16-50 | bearer-token introspection | Yes, see 2 | | Platform lead |

Capabilities are read from the cloned lines (spot-checked for clones 1, 2, 3, 4, 9, 11 and 14); the rest follow their family.

Families: service bootstrap (clones 1, 6, 8, 13), token introspection (2, 7, 10, 14), audit helper (9), in-file repeats (4, 11, 12), brand logo (5), pair kept (3). Extractions are Phase 6 work; the target packages are in `docs/ARCHITECTURE.md` (`audit`, `open-banking-core`, `dpi-core`).
