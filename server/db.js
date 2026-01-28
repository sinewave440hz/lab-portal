import fs from "fs";
import path from "path";
import pg from "pg";

const { Pool } = pg;
const SCHEMA_PATH = path.join(process.cwd(), "schema.sql");

let pool;

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required");
    }
    pool = new Pool({ connectionString });
  }
  return pool;
}

export async function initDb() {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
  const db = getPool();
  await db.query(schemaSql);
  return db;
}
