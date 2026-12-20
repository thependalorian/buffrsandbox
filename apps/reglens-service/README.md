# Buffr RegLens service

First-party **Buffr RegLens** Observation Deck extension (policy sludge detection + HITL).

NestJS + TypeScript — same stack as other `buffrsandbox` services.

- Port: `3021`
- Gateway: `/buffr-reglens/*` → this service
- Schema: `0024_buffr_reglens.sql`
- Upstream reference: `../../reglens` (port-source only; not a separate product). Capability audit: `GET /port-map` (`ported_from_upstream` / `not_ported`). Ported: finding lifecycle, citation check, rule detector, Ollama model detector, risk demo, corpus read, synthetic context, pre-rulemaking check (POST /precheck), cross-border comparison (POST /compare). Not ported (needs an embedding/retrieval layer and an agent framework not present here): triage, retrieval + reranking, exhaustive sweep, drift detection, structural fingerprinting, RACI signoff gate, quality judge, hash-chained audit, document management/ingestion, corpus chunks writer.
- Related (not this service): NPS FMI PSD artefacts live on `regulator-workflow-service`
  `/fmi/*` — see `docs/DESIGN_SYSTEM.md` §4b. RegLens never auto-publishes; FMI never auto-licences.

## Local

```bash
export DATABASE_URL=postgres://buffr:buffr@localhost:5544/buffrsandbox
npm run dev -w @buffrsandbox/reglens-service
```

## Contract (scaffold)

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness |
| GET | `/port-map` | Upstream RegLens → Buffr RegLens map |
| POST | `/runs` | Start stub analysis (creates run + placeholder finding) |
| GET | `/runs` | List runs for `x-org-id` |
| GET | `/runs/:id` | Run + findings |
| POST | `/findings/:id/hitl` | `APPROVE` / `REFINE` / `REJECT` |

Findings never publish without HITL. Not a licence path.

**Unbundle / decouple:** Buffr RegLens stays its own service (`reglens-service`) —
do not fold sludge analysis into `observation-deck-service` or `regulator-workflow-service`.
Deck aggregates over HTTP. Standing rule: `docs/ARCHITECTURE.md`.
