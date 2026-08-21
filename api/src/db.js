import pg from "pg";

const { Pool } = pg;

function dbUrl() {
  return process.env.DIST_DATABASE_URL || process.env.DATABASE_URL || null;
}

let pool = null;

function getPool() {
  if (pool) return pool;
  const url = dbUrl();
  if (!url) return null;
  pool = new Pool({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
    max: 4,
  });
  return pool;
}

export function dbMode() {
  return process.env.DIST_DATABASE_URL ? "dist_db" : "legacy_database_url";
}

export async function getDbHealth() {
  const clientPool = getPool();
  if (!clientPool) {
    return {
      connected: false,
      mode: dbMode(),
      reason: "Set DIST_DATABASE_URL (or DATABASE_URL fallback).",
    };
  }
  try {
    const result = await clientPool.query("select now() as now");
    return {
      connected: true,
      mode: dbMode(),
      now: result.rows?.[0]?.now || null,
    };
  } catch (error) {
    return {
      connected: false,
      mode: dbMode(),
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function query(text, values = []) {
  const clientPool = getPool();
  if (!clientPool) {
    const err = new Error("Distribution DB not configured");
    err.status = 503;
    throw err;
  }
  return clientPool.query(text, values);
}
