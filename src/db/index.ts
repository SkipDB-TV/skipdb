import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
}

// Reuse the pool across invocations (dev hot reloads + warm Vercel Lambdas).
const globalForDb = globalThis as unknown as { pool?: Pool };

const pool =
  globalForDb.pool ??
  new Pool({
    connectionString,
    max: 2, // serverless: one request per instance, small pool avoids connection exhaustion
    // pg's default (10s) closed the connection between most requests, so each
    // one re-authenticated with Supabase's pooler — logged on both connect and
    // disconnect, which dominated log ingestion. Warm Vercel instances live for
    // minutes, so keep the connection that long.
    idleTimeoutMillis: 5 * 60_000,
  });

if (!globalForDb.pool) {
  // An idle connection can be dropped while the instance is frozen; pg emits
  // that on the pool, which would crash the process without a listener. The
  // pool discards the dead client and the next query reconnects.
  pool.on("error", (err) => console.error("Postgres idle client error:", err.message));
}
globalForDb.pool = pool;

export const db = drizzle(pool, { schema });
export { schema };
