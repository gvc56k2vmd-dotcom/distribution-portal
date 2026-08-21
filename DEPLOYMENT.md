# Distribution Portal — Railway deployment

## Repository

- **GitHub:** https://github.com/gvc56k2vmd-dotcom/distribution-portal
- **Railway project:** https://railway.com/project/7b93fed1-313c-4d6f-8868-2edf2cd947da

## Create / update service

1. Open the Railway project above.
2. **New → GitHub Repo** → select `gvc56k2vmd-dotcom/distribution-portal`.
3. Leave **Root Directory** empty (repo root contains `Dockerfile` + `railway.toml`).
4. Add env:

| Variable | Value |
|----------|--------|
| `DIST_DATABASE_URL` | `${{Postgres.DATABASE_URL}}` or Neon connection string |

5. Do **not** set `DIST_PORT` on Railway — use platform `PORT`.

On boot:

- `node src/migrate.js` — applies SQL migrations
- `node src/seed.js` — seeds demo data when tables are empty
- `node src/server.js` — API + static portal UI

## Verify

| Check | URL |
|-------|-----|
| Railway health | `GET /healthz` → `200` |
| API health | `GET /api/distribution/v1/health` |
| Portal UI | `/portal/FairPay Distribution Portal.html` |
