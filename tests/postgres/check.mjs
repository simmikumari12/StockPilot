import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import assert from "node:assert/strict";
import fs from "node:fs";
const db = new PGlite({ extensions: { pgcrypto } });
try {
  await db.exec(
    `create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key,email text); insert into auth.users values(gen_random_uuid(),'test@example.invalid'); create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$; select set_config('test.uid',id::text,false) from auth.users; create publication supabase_realtime; grant usage on schema auth to authenticated; grant select on all tables in schema public to authenticated; alter default privileges in schema public grant select on tables to authenticated;`,
  );
  for (const f of fs.readdirSync("supabase/migrations").sort()) {
    console.log(f);
    await db.exec(fs.readFileSync("supabase/migrations/" + f, "utf8"));
  }
  await db.exec("set role authenticated");

  const create = async (name, demo = true) =>
    (
      await db.query(
        "select public.create_organization_with_owner($1,'Tester',$2) id",
        [name, demo],
      )
    ).rows[0].id;
  const count = async (table) =>
    (await db.query("select count(*)::int n from public." + table)).rows[0].n;
  const org = await create("Example's home");
  assert.equal(await create("Example's home"), org);
  for (const [table, total] of Object.entries({
    organizations: 1,
    properties: 50,
    inventory: 400,
    restock_requests: 10,
    suppliers: 3,
    products: 8,
  }))
    assert.equal(await count(table), total, table);
  await create("Rental #1!", false);
  await create("東京", false);
  assert.equal(await count("organizations"), 3);
  assert.equal(await count("properties"), 50);
  await db.exec(
    "reset role; with legacy as (insert into public.organizations(name,slug,created_by) values('Previous','previous',auth.uid()) returning id) insert into public.organization_members(organization_id,user_id,role,status) select id,auth.uid(),'viewer','active' from legacy; set role authenticated",
  );
  await assert.rejects(create("Previous"), /not authorized/);
  await db.exec(
    "reset role; insert into auth.users values(gen_random_uuid(),'other@example.invalid'); select set_config('test.uid',id::text,false) from auth.users where email='other@example.invalid'; set role authenticated",
  );
  assert.equal(await count("properties"), 0);
  assert.equal(await count("inventory"), 0);
  console.log("PASS onboarding, demo counts, retry, names, separate user");
} finally {
  await db.close();
}
