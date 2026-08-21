# Distribution Microservice

**Role:** FairPay Ops owner of distribution / agent / card-inventory / field-recon domain data.

```mermaid
flowchart LR
  Design[Distribution_design]
  Api[Distribution_API]
  Neon[(DIST_DATABASE_URL)]
  Transport[Transport_API]
  Design -->|HTTP only| Api
  Api -->|owned writes + reads| Neon
  Api -->|card projections| Transport
```

## Owns

- Agent network records (`distribution_agent` — initial schema)
- Card inventory, sales, assignment (future tables)
- Daily recon, wallet top-ups (future)
- Field surveys and tasks (future)

## Does not own

- Live Dash/POS card taps — read via Transport sync / `proj_card_*`
- Association master data — projection from Association API

## Deploy

- Local: `npm run distribution:start` → `:4171`
- Env: `DIST_DATABASE_URL` (falls back to `DATABASE_URL` in legacy mode)
- Railway root: repo root with `Dockerfile` + `railway.toml`
- Standalone repo: `Tenderize-AI/FairPay-distribution-portal`

**Important:** On Railway do **not** set `DIST_PORT` — use platform `PORT`.
