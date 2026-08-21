import { query } from "./db.js";

function normalizeAgent(row) {
  return {
    id: row.agent_id,
    code: row.agent_code,
    name: row.agent_name,
    region: row.region,
    accessLevel: row.access_level,
    status: row.status,
    cardsOnHand: Number(row.cards_on_hand || 0),
    lastReconDate: row.last_recon_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listAgents({ limit = 100, offset = 0, region, status } = {}) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 100, 500));
  const safeOffset = Math.max(0, Number(offset) || 0);

  const filters = [];
  const values = [];
  if (region) {
    values.push(region);
    filters.push(`region = $${values.length}`);
  }
  if (status) {
    values.push(status);
    filters.push(`status = $${values.length}`);
  }

  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  values.push(safeLimit, safeOffset);

  const sql = `
    select
      agent_id, agent_code, agent_name, region, access_level,
      status, cards_on_hand, last_recon_date, created_at, updated_at
    from distribution_agent
    ${where}
    order by agent_name asc
    limit $${values.length - 1} offset $${values.length}
  `;

  const result = await query(sql, values);
  return result.rows.map(normalizeAgent);
}

export async function getDashboardStats() {
  const [agentRes, cardRes, walletRes, txnRes] = await Promise.all([
    query(`select count(*) as total, count(*) filter (where status='active') as active from distribution_agent`),
    query(`select count(*) as total, count(*) filter (where status='in_stock') as in_stock, count(*) filter (where status='sold') as sold, count(*) filter (where status='assigned') as assigned from card_inventory`),
    query(`select coalesce(sum(balance),0) as total_balance, coalesce(sum(total_sales),0) as total_sales, coalesce(sum(commission_earned),0) as total_commission from agent_wallet`),
    query(`select count(*) as today_count, coalesce(sum(amount),0) as today_amount from daily_transaction where txn_date = CURRENT_DATE`),
  ]);

  return {
    agents: { total: Number(agentRes.rows[0].total), active: Number(agentRes.rows[0].active) },
    cards: {
      total: Number(cardRes.rows[0].total),
      inStock: Number(cardRes.rows[0].in_stock),
      sold: Number(cardRes.rows[0].sold),
      assigned: Number(cardRes.rows[0].assigned),
    },
    wallets: {
      totalBalance: Number(walletRes.rows[0].total_balance),
      totalSales: Number(walletRes.rows[0].total_sales),
      totalCommission: Number(walletRes.rows[0].total_commission),
    },
    todayTransactions: {
      count: Number(txnRes.rows[0].today_count),
      amount: Number(txnRes.rows[0].today_amount),
    },
  };
}

export async function listCards({ limit = 100, offset = 0, status, agentId } = {}) {
  const filters = [];
  const values = [];
  if (status) { values.push(status); filters.push(`status = $${values.length}`); }
  if (agentId) { values.push(agentId); filters.push(`assigned_agent_id = $${values.length}`); }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  values.push(Math.min(Number(limit) || 100, 500), Math.max(Number(offset) || 0, 0));

  const result = await query(`
    select c.*, a.agent_name from card_inventory c
    left join distribution_agent a on a.agent_id = c.assigned_agent_id
    ${where} order by c.created_at desc
    limit $${values.length - 1} offset $${values.length}
  `, values);

  return result.rows.map((r) => ({
    id: r.card_id,
    cardNumber: r.card_number,
    batchCode: r.batch_code,
    agentId: r.assigned_agent_id,
    agentName: r.agent_name,
    status: r.status,
    cardType: r.card_type,
    balance: Number(r.balance),
    soldAt: r.sold_at,
    createdAt: r.created_at,
  }));
}

export async function listWallets({ limit = 50, offset = 0 } = {}) {
  const result = await query(`
    select w.*, a.agent_name, a.agent_code, a.region
    from agent_wallet w
    join distribution_agent a on a.agent_id = w.agent_id
    order by w.balance desc
    limit $1 offset $2
  `, [Math.min(Number(limit) || 50, 200), Math.max(Number(offset) || 0, 0)]);

  return result.rows.map((r) => ({
    walletId: r.wallet_id,
    agentId: r.agent_id,
    agentName: r.agent_name,
    agentCode: r.agent_code,
    region: r.region,
    balance: Number(r.balance),
    totalDeposits: Number(r.total_deposits),
    totalSales: Number(r.total_sales),
    commissionEarned: Number(r.commission_earned),
    lastDepositDate: r.last_deposit_date,
  }));
}

export async function listTransactions({ limit = 100, offset = 0, agentId, date } = {}) {
  const filters = [];
  const values = [];
  if (agentId) { values.push(agentId); filters.push(`t.agent_id = $${values.length}`); }
  if (date) { values.push(date); filters.push(`t.txn_date = $${values.length}`); }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  values.push(Math.min(Number(limit) || 100, 500), Math.max(Number(offset) || 0, 0));

  const result = await query(`
    select t.*, a.agent_name from daily_transaction t
    join distribution_agent a on a.agent_id = t.agent_id
    ${where} order by t.created_at desc
    limit $${values.length - 1} offset $${values.length}
  `, values);

  return result.rows.map((r) => ({
    id: r.txn_id,
    agentId: r.agent_id,
    agentName: r.agent_name,
    type: r.txn_type,
    amount: Number(r.amount),
    reference: r.reference,
    date: r.txn_date,
    createdAt: r.created_at,
  }));
}
