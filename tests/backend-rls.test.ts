import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

// Exercise the actual migration on an isolated PostgreSQL engine. Only the
// Supabase-managed auth/storage tables and role/JWT plumbing are simulated.
const fixture = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create schema storage;
  create table auth.users(id uuid primary key);
  create table auth.mfa_factors(user_id uuid, status text);
  create function auth.jwt() returns jsonb language sql stable as $$
    select nullif(current_setting('request.jwt.claims', true),'')::jsonb
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select (auth.jwt()->>'sub')::uuid
  $$;
  grant usage on schema auth, storage to anon, authenticated, service_role;
  create table storage.buckets(id text, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects(bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant insert, select on storage.objects to authenticated;
`;

test("migration, rate limiter, grants, row policies and history", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(fixture);
  await db.exec(await readFile("supabase/migrations/202612140001_secure_hind_pay.sql", "utf8"));
  const admin = "00000000-0000-4000-8000-000000000001";
  const editor = "00000000-0000-4000-8000-000000000002";
  const sales = "00000000-0000-4000-8000-000000000003";
  const unassigned = "00000000-0000-4000-8000-000000000004";
  const asStaff = async (id: string, aal = "aal1") => {
    await db.exec("reset role; set role authenticated");
    await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ sub: id, aal })]);
  };
  async function scalar<T>(sql: string): Promise<T> {
    const { rows } = await db.query<Record<string, T>>(sql);
    return Object.values(rows[0])[0];
  }
  const denied = (sql: string) =>
    assert.rejects(db.query(sql), (error: Error & { code?: string }) => error.code === "42501");
  const insertLead = `insert into public.leads(property_type,monthly_bill,name,mobile,whatsapp,
    email,city,pin,solution,preferred_time,source,page_url,consent_text,consent_version,consent_at)
    values ('Home',750,'Sample','9000000000','9000000000','test@example.invalid','Sample',
    '100000','unsure','Any time','web','https://example.invalid','test','v1',now())`;
  const insertCallback = `insert into public.callback_requests(name,mobile,preferred_time,
    source,page_url,consent_text,consent_version,consent_at)
    values ('Sample','9000000000','Any time','web','https://example.invalid','test','v1',now())`;
  await db.exec(`
    insert into auth.users values ('${admin}'), ('${sales}'), ('${editor}'), ('${unassigned}');
    insert into public.profiles(id,role) values ('${admin}','admin'), ('${sales}','sales'), ('${editor}','editor');
    insert into auth.mfa_factors values ('${admin}','verified');
    insert into public.posts(slug,title) values ('draft','draft');
    insert into public.posts(slug,title,published,published_at,author,image_url,alt)
      values ('today','live',true,now(),'Test','/test.webp','test'),
             ('future','future',true,now()+interval '1 hour','Test','/test.webp','test');
  `);
  await t.test("all application tables have RLS enabled", async () => {
    assert.deepEqual(
      (
        await db.query(`
      select tablename from pg_tables where schemaname in ('public','private') and not rowsecurity
    `)
      ).rows,
      [],
    );
  });
  const limitSql = "select public.check_intake_limit(repeat('a',64))";
  await t.test("trusted ingestion stores a lead and callback, but cannot select them", async () => {
    await db.exec("set role service_role");
    await db.query(insertLead);
    await db.query(insertCallback);
    await denied("select * from public.leads");
  });
  await t.test("shared server budget blocks attempt six and recovers after expiry", async () => {
    await db.exec("set role service_role");
    for (let i = 1; i <= 7; i++) assert.equal(await scalar(limitSql), i <= 5);
    assert.equal(await scalar(limitSql.replace("'a'", "'b'")), true);
    await db.exec("reset role; update private.intake_limits set expires_at = now(); set role service_role");
    assert.equal(await scalar(limitSql), true);
  });
  await t.test(
    "public visitors cannot access leads, insert directly, list drafts or invoke staff functions",
    async () => {
      await db.exec("set role anon");
      for (const table of [
        "leads",
        "profiles",
        "lead_events",
        "callback_requests",
        "audit_log",
        "delivery_log",
      ]) {
        await denied("select * from public." + table);
      }
      await denied(insertLead);
      await denied(insertCallback);
      await denied(limitSql);
      await denied("select public.lead_metrics()");
      assert.equal(await scalar("select count(*)::int from public.posts"), 1);
      assert.equal(await scalar("select title from public.posts"), "live");
      await denied("insert into public.site_settings(key,value) values ('demo','{}')");
    },
  );
  await t.test(
    "unassigned accounts, sales and pending MFA users cannot access PII or elevate roles",
    async () => {
      for (const id of [unassigned, sales, admin]) {
        await asStaff(id);
        await denied("update public.profiles set role='admin'");
        await denied(insertLead);
        await denied("select public.record_export(1,'leads')");
        await denied("insert into storage.objects values ('media','test.jpg')");
        for (const table of ["leads", "callback_requests", "lead_events", "audit_log", "delivery_log"]) {
          assert.equal(await scalar("select count(*)::int from public." + table), 0);
        }
        assert.equal((await db.query("update public.leads set status='Lost' returning id")).rows.length, 0);
        assert.equal(await scalar("select count(*)::int from public.posts"), 1);
        if (id === sales) {
          assert.deepEqual(await scalar("select public.lead_metrics()"), { total: 1, new: 1, converted: 0 });
        } else {
          await denied("select public.lead_metrics()");
        }
      }
    },
  );
  await t.test("editor can only edit permitted columns, export, publish and upload", async () => {
    await asStaff(editor);
    await denied(insertLead);
    await denied(limitSql);
    await denied("update public.leads set mobile='9999999999'");
    await denied("delete from public.leads");
    await denied("delete from public.lead_events");
    assert.equal(await scalar("select count(*)::int from public.posts"), 3);
    assert.equal(await scalar("select count(*)::int from public.lead_events"), 2);
    await db.exec(`
      update public.leads set status='Converted', notes='done';
      update public.callback_requests set status='Contacted';
      insert into storage.objects values ('media','test.jpg');
      insert into public.site_settings(key,value) values ('demo','{}');
      select public.record_export(1,'leads');
    `);
    await denied("insert into storage.objects values ('other','test.jpg')");
    assert.equal(await scalar("select count(*)::int from public.lead_events"), 4);
    assert.equal(await scalar("select count(*)::int from public.audit_log"), 0);
  });
  await t.test(
    "admin with verified MFA sees audit entries, immutable event history and metrics",
    async () => {
      await asStaff(admin, "aal2");
      assert.deepEqual(await scalar("select public.lead_metrics()"), { total: 1, new: 0, converted: 1 });
      assert.equal(await scalar("select notes from public.lead_events where status='Converted'"), "done");
      assert.equal(await scalar("select actor_id from public.audit_log where action='export'"), editor);
      assert.deepEqual(
        await scalar("select details from public.audit_log where entity='leads' and action='update'"),
        { fields: ["notes", "status"] },
      );
      await denied("delete from public.audit_log");
      await denied("update public.lead_events set notes='changed'");
    },
  );
  await t.test("seven seeded drafts stay private and require review even for admin", async () => {
    await db.exec("reset role");
    const seed = await readFile("supabase/seed.sql", "utf8");
    await db.exec(seed);
    await db.exec(seed);
    await asStaff(admin, "aal2");
    const { rows } = await db.query<{ slug: string }>(`
      select slug from public.posts where not published and author='[EDIT: author]'
      and content like '%DRAFT – needs expert review%' and seo_title <> '' and seo_description <> ''
      and image_url <> '' and alt <> ''
    `);
    assert.equal(rows.length, 7);
    for (const { slug } of rows) {
      for (const change of ["", ",author='Reviewed'", ",content='<p>Revised.</p>'"]) {
        await assert.rejects(
          db.query("update public.posts set published=true,published_at=now()" + change + " where slug=$1", [
            slug,
          ]),
          { code: "23514", constraint: "post_reviewed" },
        );
      }
    }
    await db.exec("set role anon");
    assert.equal(await scalar("select count(*)::int from public.posts"), 1);
    assert.equal(await scalar("select title from public.posts"), "live");
  });
});
