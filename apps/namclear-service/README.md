# namclear-service

ACH clearing for Buffr Sandbox NPS FMI. Port **3026**, gateway `/namclear`.

Owns `namclear_*` tables only. Streams: **EnDo**, **EnCr**. Instant payments live on
`ips-service` — do not fold IPS into Namclear.

## Key routes

| Method | Path | Notes |
|---|---|---|
| POST | `/instructions` | Enqueue clearing instruction (cut-off aware when cycles exist) |
| POST | `/batches/run` | Net batch → HTTP `UPSTREAM_NISS` `/settlements/from-clearing` |
| GET | `/batches/:id` | Batch status |
| GET | `/net-positions` | Immutable net positions for a batch |
| GET | `/cycles` | ACH cycles (12h00 / 16h40 weekday; Sat 13h00) |
| POST | `/cycles/:id/close` | Close open cycle |

Sandbox only — not live Namclear.
