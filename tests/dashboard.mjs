import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

test("Only a confirmed matching Google identity claims the dashboard invite once", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const schema = readFileSync(
    new URL("../supabase/schema.sql", import.meta.url),
    "utf8",
  );
  await db.exec(`
 create role anon;
 create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key, email text,email_confirmed_at timestamptz,deleted_at timestamptz);
 create table auth.identities(user_id uuid, provider text,identity_data jsonb);
 create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;
 insert into auth.users values(auth.uid(),'Example@example.com',now(),null);
 create table public.study(user_id uuid);
 create table public.ai_usage(day date,count integer);
 ${schema.slice(schema.indexOf("-- Admin dashboard"))}
 insert into public.dashboard_invites values('example@example.com');
 `);
  async function stats() {
    await db.exec("set role authenticated");
    try {
      return (await db.query("select public.dashboard_stats() as stats"))
        .rows[0].stats;
    } finally {
      await db.exec("reset role");
    }
  }
  assert.equal(await stats(), null);
  await db.exec(
    `insert into auth.identities values(auth.uid(),'google','{"email":"example@example.com","email_verified":false}')`,
  );
  assert.equal(await stats(), null);
  await db.exec(
    `update auth.identities set identity_data='{"email":"example@example.com","email_verified":true}'`,
  );
  const expected = { accounts: 1, students: 0, calls: 0 };
  assert.deepEqual(await stats(), expected);
  assert.equal(
    (await db.query("select * from public.dashboard_invites")).rows.length,
    0,
  );
  assert.deepEqual(await stats(), expected);
});
