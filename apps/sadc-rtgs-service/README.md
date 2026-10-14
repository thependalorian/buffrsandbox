# sadc-rtgs-service

Regional RTGS + TCIB roadmap sandbox. Port **3028**, gateway `/sadc-rtgs`.

Owns `sadc_rtgs_*`. **PSDIR-10:** cease SADC-RTGS for CMA low-value EFTs by **31 Mar 2027**;
execute via TCIB from **1 Apr 2027**. Sandbox clock can force TCIB-only path after
simulated 2027-04-01.

## Key routes

| Method | Path | Notes |
|---|---|---|
| POST | `/payments` | Regional payment; TCIB flag when mandatory |
| GET | `/settlements/:id` | Settlement view |
| GET | `/roadmap` | PSDIR-10 type_definition roadmap |

Not live SADC-RTGS operator. See `docs/DESIGN_SYSTEM.md` §4b.
