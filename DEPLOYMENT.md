# Distribution Portal — Railway deployment

Deploy the standalone Distribution Portal repo to Railway (same pattern as Launch Portal).

## Repository

- GitHub: https://github.com/Tenderize-AI/FairPay-distribution-portal
- Railway project: https://railway.com/project/7b93fed1-313c-4d6f-8868-2edf2cd947da

## Create service

1. Open the Railway project above.
2. **New → GitHub Repo** → select `Tenderize-AI/FairPay-distribution-portal`.
3. Leave **Root Directory** empty (repo root contains `Dockerfile` + `railway.toml`).
4. Add env:

| Variable | Value |
|----------|--------|
| `DIST_DATABASE_URL` | `${{Postgres.DATABASE_URL}}` or Neon connection string |

5. Do **not** set `DIST_PORT` on Railway — use platform `PORT`.

On boot:

- `node src/migrate.js` — applies `api/db/migration/V1__distribution_schema.sql`
- `node src/seed.js` — seeds demo agents when table is empty
- `node src/server.js` — API + static portal UI

## Verify

Production URL: **https://distribution-portal-production-3378.up.railway.app**

| Check | URL |
|-------|-----|
| Railway health | `GET /healthz` → `200` |
| API health | `GET /api/distribution/v1/health` → `200` when DB connected |
| Agents | `GET /api/distribution/v1/agents` |
| Portal UI | `/portal/FairPay Distribution Portal.html` |
