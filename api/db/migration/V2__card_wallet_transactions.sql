-- V2: Card inventory, agent wallets, daily transactions

CREATE TABLE IF NOT EXISTS card_inventory (
  card_id VARCHAR(32) PRIMARY KEY,
  card_number VARCHAR(20) NOT NULL UNIQUE,
  batch_code VARCHAR(32),
  assigned_agent_id VARCHAR(32) REFERENCES distribution_agent(agent_id),
  status VARCHAR(20) NOT NULL DEFAULT 'in_stock',
  card_type VARCHAR(20) NOT NULL DEFAULT 'standard',
  balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  sold_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_card_inventory_agent ON card_inventory(assigned_agent_id);
CREATE INDEX IF NOT EXISTS idx_card_inventory_status ON card_inventory(status);

CREATE TABLE IF NOT EXISTS agent_wallet (
  wallet_id VARCHAR(32) PRIMARY KEY,
  agent_id VARCHAR(32) NOT NULL UNIQUE REFERENCES distribution_agent(agent_id),
  balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_deposits NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_sales NUMERIC(12,2) NOT NULL DEFAULT 0,
  commission_earned NUMERIC(12,2) NOT NULL DEFAULT 0,
  last_deposit_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_transaction (
  txn_id VARCHAR(32) PRIMARY KEY,
  agent_id VARCHAR(32) NOT NULL REFERENCES distribution_agent(agent_id),
  txn_type VARCHAR(20) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  reference TEXT,
  txn_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_txn_agent ON daily_transaction(agent_id);
CREATE INDEX IF NOT EXISTS idx_daily_txn_date ON daily_transaction(txn_date);
