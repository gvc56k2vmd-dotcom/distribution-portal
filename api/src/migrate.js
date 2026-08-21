import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadRootEnv } from "./loadEnv.js";
import { getDbHealth, query } from "./db.js";

loadRootEnv();

async function migrate() {
  const health = await getDbHealth();
  if (!health.connected) {
    console.warn("[migrate] DB not configured — skipping schema apply");
    return;
  }

  const here = path.dirname(fileURLToPath(import.meta.url));
  const migrationDir = path.resolve(here, "../db/migration");
  const files = fs.readdirSync(migrationDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationDir, file), "utf8");
    await query(sql);
    console.log(`[migrate] applied ${file}`);
  }
}

migrate().catch((error) => {
  console.error("[migrate] failed:", error);
  process.exit(1);
});
