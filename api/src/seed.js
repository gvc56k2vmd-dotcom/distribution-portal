import { loadRootEnv } from "./loadEnv.js";
import { getDbHealth, query } from "./db.js";

loadRootEnv();

const SEED_AGENTS = [
  ["A1", "AGT-JHB-001", "Thabo Maseko", "Gauteng", "AGENT", "active", 420, "2026-08-17"],
  ["A2", "AGT-JHB-002", "Lerato Khumalo", "Gauteng", "TDR", "active", 180, "2026-08-17"],
  ["A3", "AGT-KZN-001", "Sipho Nkosi", "KwaZulu-Natal", "AGENT", "active", 310, "2026-08-16"],
  ["A4", "AGT-WC-001", "Pieter van Wyk", "Western Cape", "EXECUTIVE", "active", 95, "2026-08-15"],
  ["A5", "AGT-LP-001", "Nomsa Dlamini", "Limpopo", "AGENT", "inactive", 0, "2026-08-10"],
];

const SEED_CARDS = [
  ["C001", "5200-0001-0001", "BATCH-2026-08A", "A1", "sold", "standard", 150.00, "2026-08-17"],
  ["C002", "5200-0001-0002", "BATCH-2026-08A", "A1", "assigned", "standard", 0, null],
  ["C003", "5200-0001-0003", "BATCH-2026-08A", "A2", "sold", "premium", 500.00, "2026-08-16"],
  ["C004", "5200-0001-0004", "BATCH-2026-08B", "A3", "assigned", "standard", 0, null],
  ["C005", "5200-0001-0005", "BATCH-2026-08B", null, "in_stock", "standard", 0, null],
  ["C006", "5200-0001-0006", "BATCH-2026-08B", null, "in_stock", "premium", 0, null],
  ["C007", "5200-0001-0007", "BATCH-2026-08A", "A3", "sold", "standard", 200.00, "2026-08-17"],
  ["C008", "5200-0001-0008", "BATCH-2026-08B", "A4", "assigned", "standard", 0, null],
];

const SEED_WALLETS = [
  ["W1", "A1", 3200.00, 8000.00, 12500.00, 625.00, "2026-08-17"],
  ["W2", "A2", 1800.00, 5000.00, 7200.00, 360.00, "2026-08-17"],
  ["W3", "A3", 4100.00, 10000.00, 15800.00, 790.00, "2026-08-16"],
  ["W4", "A4", 950.00, 2000.00, 3100.00, 155.00, "2026-08-15"],
];

const SEED_TXNS = [
  ["T001", "A1", "card_sale", 150.00, "Sale #1021 - Standard card", "2026-08-18"],
  ["T002", "A1", "top_up", 500.00, "Wallet top-up via EFT", "2026-08-18"],
  ["T003", "A2", "card_sale", 500.00, "Sale #1022 - Premium card", "2026-08-18"],
  ["T004", "A3", "card_sale", 200.00, "Sale #1023 - Standard card", "2026-08-18"],
  ["T005", "A3", "commission", 10.00, "Commission on sale #1023", "2026-08-18"],
  ["T006", "A1", "card_sale", 150.00, "Sale #1019 - Standard card", "2026-08-17"],
  ["T007", "A2", "deposit", 2000.00, "Cash deposit slip #DS-445", "2026-08-17"],
];

async function seed() {
  const health = await getDbHealth();
  if (!health.connected) {
    console.warn("[seed] DB not configured — skipping seed data");
    return;
  }

  const existing = await query("select count(*)::int as count from distribution_agent");
  const agentsExist = (existing.rows[0]?.count || 0) > 0;

  if (!agentsExist) {
    for (const row of SEED_AGENTS) {
      await query(
        `insert into distribution_agent (agent_id, agent_code, agent_name, region, access_level, status, cards_on_hand, last_recon_date)
         values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (agent_id) do nothing`, row
      );
    }
    console.log(`[seed] inserted ${SEED_AGENTS.length} distribution agents`);
  } else {
    console.log("[seed] agents already exist — skipping agent seed");
  }

  for (const [cardId, cardNumber, batchCode, agentId, status, cardType, balance, soldAt] of SEED_CARDS) {
    await query(
      `insert into card_inventory (card_id, card_number, batch_code, assigned_agent_id, status, card_type, balance, sold_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (card_id) do nothing`,
      [cardId, cardNumber, batchCode, agentId, status, cardType, balance, soldAt]
    );
  }
  console.log(`[seed] inserted ${SEED_CARDS.length} cards`);

  for (const row of SEED_WALLETS) {
    await query(
      `insert into agent_wallet (wallet_id, agent_id, balance, total_deposits, total_sales, commission_earned, last_deposit_date)
       values ($1,$2,$3,$4,$5,$6,$7) on conflict (wallet_id) do nothing`, row
    );
  }
  console.log(`[seed] inserted ${SEED_WALLETS.length} wallets`);

  for (const row of SEED_TXNS) {
    await query(
      `insert into daily_transaction (txn_id, agent_id, txn_type, amount, reference, txn_date)
       values ($1,$2,$3,$4,$5,$6) on conflict (txn_id) do nothing`, row
    );
  }
  console.log(`[seed] inserted ${SEED_TXNS.length} transactions`);
}

seed().catch((error) => {
  console.error("[seed] failed:", error);
  process.exit(1);
});
