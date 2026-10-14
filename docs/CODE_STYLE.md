---
status: canonical
owner: Platform lead
last_reviewed: 2026-10-14
supersedes: docs/naming-conventions.md (naming section), docs/quality notes
superseded_by:
---

# CODE_STYLE

Rules for code in this repository. Naming detail by layer: `docs/naming-conventions.md` (reference). Import rules: `docs/ARCHITECTURE.md` section 4.

1. **DRY.** One authoritative home for every rule, constant, type, status, price, cap, fee, limit, copy string, API shape and schema fact. The third occurrence of the same capability is extracted (`docs/audits/duplication-register.md`); security-relevant duplication is extracted at the second.
2. **KISS and YAGNI.** The simplest design that satisfies the requirement and the Security Standard. No option, wrapper, abstraction or package without a current consumer. A new package is created at its second consumer, or its first when the concern is security-relevant (money, tenancy, idempotency, audit).
3. **Boy Scout.** Every file touched is left cleaner: unused imports and exports removed, names improved, a missing test added, a stale comment replaced. Cleanup goes in its own commit where practical.
4. **Capability naming.** Write the capability sentence first. If it needs a document, statute, standard, vendor, product or phase label, the name is wrong (`docs/audits/naming-audit.md` has the dictionary). No provenance in table, column, domain, service or component names. Statute references belong in comments that explain why.
5. **Language and stack.** TypeScript, NestJS 11 (Express 5), Next.js 15; exact dependency versions, no `^` or `~`; lockfile committed; 7-day cool-down for new releases.
6. **Modules and functions.** A file has one reason to change. A function does one thing and fits on a screen. A service `main.ts` that grows past a few hundred lines is split by capability, not by layer. Public functions and exported types carry a docstring stating what they do, inputs, and failure behaviour.
7. **No dead code, no commented-out code, no stubs, no placeholders.** A TODO needs an owner, date and tracked item. Unused exports and dependencies are removed (`npm run deadcode`).
8. **No duplication above the threshold** (jscpd 1 percent, 15 lines, 50 tokens; `npm run duplication`).
9. **Logging.** Through the project logger (`@buffrsandbox/telemetry`); never raw `console.*` in committed code.
10. **SQL.** Parameterised queries only, `org_id` on every operational query, no string-built SQL, no triggers or business logic in the database, no `ON DELETE CASCADE`, soft deletes only.
11. **Copy.** User-facing strings live in `lib/copy/` modules, not on pages; no emojis in UI copy, code, comments or docs; no phase-number or teaser-flag language in product copy.
12. **Money.** Decimal strings or integer minor units in code; never floating point; always with a currency code.
13. **Imports.** `apps/*` imports `packages/*`; packages import no app; services never import another service; cross-service data goes through HTTP.
14. **Tests.** New non-trivial logic ships with a test that fails without it (TESTING.md).
