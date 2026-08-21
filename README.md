# Distribution Portal

FairPay Distribution Portal — Design Canvas + API microservice for field agents, card inventory, and daily operations.

**Source of truth:** https://github.com/gvc56k2vmd-dotcom/distribution-portal

## Design workflow

1. Edit the Design Canvas source:

   `design/FairPay Distribution Portal design/Distribution Portal.dc.html`

2. Preview locally:

   ```bash
   npm install
   npm start
   ```

   - Editable design: http://localhost:4171/portal/Distribution%20Portal.dc.html
   - Bundled export: http://localhost:4171/portal/FairPay%20Distribution%20Portal.html

3. When ready for production, re-export `FairPay Distribution Portal.html` from Design Canvas.

4. Commit and push:

   ```bash
   git add design/
   git commit -m "Describe your design change"
   git push origin main
   ```

## Quick start

```bash
npm install
npm start   # http://localhost:4171
```

## Railway

See [`DEPLOYMENT.md`](DEPLOYMENT.md).

After deploy:

- Portal UI: `/portal/FairPay Distribution Portal.html`
- API: `/api/distribution/v1/agents`
- Health: `/healthz`
