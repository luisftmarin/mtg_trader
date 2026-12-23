import { describe, it } from "node:test";
import assert from "node:assert/strict";

process.env.DATABASE_URL ||= "postgresql://user:pass@localhost:5432/test";
const { sslFor } = await import("./db.js");

describe("sslFor", () => {
  it("turns TLS off for Railway's private network", () => {
    assert.equal(sslFor("postgresql://postgres:pw@postgres.railway.internal:5432/railway", ""), false);
  });

  it("turns TLS off for local Postgres", () => {
    assert.equal(sslFor("postgresql://me@localhost:5432/mtg", ""), false);
    assert.equal(sslFor("postgresql://me@127.0.0.1:5432/mtg", ""), false);
  });

  it("keeps TLS on for hosts reached over the internet", () => {
    assert.deepEqual(sslFor("postgresql://postgres:pw@db.abc.supabase.co:5432/postgres", ""), { rejectUnauthorized: false });
    assert.deepEqual(sslFor("postgresql://postgres:pw@shuttle.proxy.rlwy.net:12345/railway", ""), { rejectUnauthorized: false });
  });

  it("honours DATABASE_SSL=false", () => {
    assert.equal(sslFor("postgresql://postgres:pw@db.abc.supabase.co:5432/postgres", "false"), false);
  });
});
