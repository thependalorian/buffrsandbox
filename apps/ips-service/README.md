# ips-service

Domestic Instant Payment System (sandbox). Port **3029**, gateway `/ips`.

Owns `ips_*`. **24/7** irrevocable push (sandbox: no undo; reverse = new instruction).
Optional CoP via `UPSTREAM_COP`. Settles via `UPSTREAM_NISS` T+0.

Does **not** claim to be a named commercial IPS (WayaMe etc.). BoN workbook has no IPS
series yet — this is the pre-production rail.

## Key routes

| Method | Path | Notes |
|---|---|---|
| POST | `/payments` | Create + confirm + settle path |
| GET | `/payments/:id` | Status |
| POST | `/payments/:id/confirm` | Real-time confirmation artefact |

Use cases: P2P / P2B minimum. Interchange stub aligned to **PSD-11**. See
`docs/nps-fmi.md` and `docs/regulatory-nps.md`.
