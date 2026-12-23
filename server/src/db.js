import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL in .env — copy .env.example to .env and fill it in.");
  process.exit(1);
}

// Railway's private network (*.railway.internal) and local Postgres don't
// speak TLS; hosted databases reached over the internet (Supabase, Railway's
// public proxy) require it. DATABASE_SSL=false forces it off.
export function sslFor(url, flag = process.env.DATABASE_SSL) {
  if (String(flag).toLowerCase() === "false") return false;
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // Unparseable URL: keep the safe default and let pg report the real error.
  }
  if (host.endsWith(".railway.internal") || host === "localhost" || host === "127.0.0.1") return false;
  return { rejectUnauthorized: false };
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: sslFor(process.env.DATABASE_URL),
});
