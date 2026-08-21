-- Distribution portal owned schema (initial)

CREATE TABLE IF NOT EXISTS distribution_agent (
  agent_id VARCHAR(32) PRIMARY KEY,
  agent_code VARCHAR(32) NOT NULL UNIQUE,
  agent_name TEXT NOT NULL,
  region TEXT,
  access_level VARCHAR(20) NOT NULL DEFAULT 'AGENT',
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  cards_on_hand INT NOT NULL DEFAULT 0,
  last_recon_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_distribution_agent_region ON distribution_agent(region);
CREATE INDEX IF NOT EXISTS idx_distribution_agent_status ON distribution_agent(status);
