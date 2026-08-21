import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadRootEnv } from "./loadEnv.js";
loadRootEnv();

import express from "express";
import { dbMode, getDbHealth } from "./db.js";
import { listAgents, getDashboardStats, listCards, listWallets, listTransactions } from "./service.js";

const KNOWN_PORTALS = [
  "association",
  "distribution",
  "launch",
  "transport",
  "commercial",
  "finance",
  "hr",
  "product",
  "marketing",
  "wallet",
  "legal",
];

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../..");
const designRoot = path.join(repoRoot, "design", "FairPay Distribution Portal design");
const portalHtml = "FairPay Distribution Portal.html";

const app = express();
app.use(express.json({ limit: "2mb" }));

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

function fail(res, err, label) {
  const status = err && typeof err.status === "number" ? err.status : 503;
  res.status(status >= 400 && status < 600 ? status : 503).json({
    error: err instanceof Error ? err.message : label,
    policy: "Distribution design must call Distribution API only",
  });
}

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true, service: "distribution" });
});

app.get("/", (_req, res) => {
  res.redirect("/portal/FairPay%20Distribution%20Portal.html");
});

app.use("/portal", express.static(designRoot, { index: false }));

app.get(["/health", "/api/distribution/v1/health"], async (_req, res) => {
  const db = await getDbHealth();
  res.status(db.connected ? 200 : 503).json({
    service: "distribution",
    role: "microservice",
    portal: "distribution",
    knownPortals: KNOWN_PORTALS,
    db,
    ui: `/portal/${portalHtml}`,
    policy: {
      designCalls: "Distribution HTTP only",
      cardData: "Transport projections (proj_card_*) — never Dash/POS from design",
      ownership: "agents, inventory, recon, field ops",
    },
  });
});

app.get("/api/distribution/v1/agents", async (req, res) => {
  try {
    const agents = await listAgents({
      limit: req.query.limit,
      offset: req.query.offset,
      region: req.query.region ? String(req.query.region) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
    });
    res.json({ count: agents.length, agents });
  } catch (err) {
    fail(res, err, "agent list failed");
  }
});

app.get("/api/distribution/v1/dashboard", async (_req, res) => {
  try {
    const stats = await getDashboardStats();
    res.json(stats);
  } catch (err) {
    fail(res, err, "dashboard stats failed");
  }
});

app.get("/api/distribution/v1/cards", async (req, res) => {
  try {
    const cards = await listCards({
      limit: req.query.limit,
      offset: req.query.offset,
      status: req.query.status ? String(req.query.status) : undefined,
      agentId: req.query.agentId ? String(req.query.agentId) : undefined,
    });
    res.json({ count: cards.length, cards });
  } catch (err) {
    fail(res, err, "card list failed");
  }
});

app.get("/api/distribution/v1/wallets", async (req, res) => {
  try {
    const wallets = await listWallets({ limit: req.query.limit, offset: req.query.offset });
    res.json({ count: wallets.length, wallets });
  } catch (err) {
    fail(res, err, "wallet list failed");
  }
});

app.get("/api/distribution/v1/transactions", async (req, res) => {
  try {
    const txns = await listTransactions({
      limit: req.query.limit,
      offset: req.query.offset,
      agentId: req.query.agentId ? String(req.query.agentId) : undefined,
      date: req.query.date ? String(req.query.date) : undefined,
    });
    res.json({ count: txns.length, transactions: txns });
  } catch (err) {
    fail(res, err, "transaction list failed");
  }
});

const port = Number(process.env.DIST_PORT || process.env.PORT || 4171);
app.listen(port, () => {
  console.log(`[distribution-api] listening on :${port}`);
  console.log(`[distribution-api] portal UI at /portal/${portalHtml}`);
});
