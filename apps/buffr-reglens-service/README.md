# Buffr RegLens service

First-party **Buffr RegLens** Observation Deck extension (policy sludge detection + HITL).

NestJS + TypeScript — same stack as other `buffrsandbox` services.

- Port: `3021`
- Gateway: `/buffr-reglens/*` → this service
- Schema: `0024_buffr_reglens.sql`
- Upstream reference: `../../reglens` (corpus + agent patterns — port follow-on)
- Related (not this service): NPS FMI PSD artefacts live on `regulator-workflow-service`
  `/fmi/*` — see `docs/DESIGN_SYSTEM.md` §4b. RegLens never auto-publishes; FMI never auto-licences.

## Local

```bash
export DATABASE_URL=postgres://buffr:buffr@localhost:5544/buffrsandbox
npm run dev -w @buffrsandbox/buffr-reglens-service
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

**Unbundle / decouple:** Buffr RegLens stays its own service (`buffr-reglens-service`) —
do not fold sludge analysis into `observation-deck-service` or `regulator-workflow-service`.
Deck aggregates over HTTP. Standing rule: `docs/service-boundaries.md`.
