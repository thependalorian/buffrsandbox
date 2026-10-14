# niss-service

Namibia Interbank Settlement System (RTGS) sandbox. Port **3027**, gateway `/niss`.

Owns `niss_*` tables. Finality: SETTLED rows are never UPDATEd; corrections are reverse
settlements. Liquidity facilities (ILF / repo / MRR) from migration `0029`.

## Key routes

| Method | Path | Notes |
|---|---|---|
| POST | `/settlements/from-clearing` | Namclear net obligations |
| POST | `/settlements/rtgs` | Gross single; `cross_border` → SADC |
| GET | `/accounts` | Settlement account balances |
| GET | `/settlements/:id` | Settlement + entries |
| GET | `/queue` | Priority queue |
| POST | `/liquidity/draw` | ILF/repo/MRR draw |
| GET | `/mrr` / `/collateral` | Facility views |
| GET | `/compliance/summary` | Sandbox fidelity summary |

Not live BoN NISS. See `docs/DESIGN_SYSTEM.md` §4b.
