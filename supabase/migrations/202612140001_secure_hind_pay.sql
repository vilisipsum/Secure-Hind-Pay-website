-- Apply to a new Supabase project. Keep private out of API exposed schemas.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('admin','editor','sales')),
  created_at timestamptz not null default now()
);

-- Users cannot assign their own role, even by updating auth.user_metadata.
-- Verified second factors require a successful step-up on this specific session.
create function private.staff_role() returns text language sql stable
security definer set search_path = '' as $$
  select role from public.profiles p
  where p.id = auth.uid() and (
    auth.jwt()->>'aal' = 'aal2'
    or not exists (
      select from auth.mfa_factors where user_id = p.id and status = 'verified'
    )
  )
$$;
revoke all on function private.staff_role() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.staff_role() to authenticated;

create type public.lead_status as enum
  ('New','Contacted','Qualified','Proposal Sent','Converted','Lost');

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  property_type text not null,
  monthly_bill numeric not null check (monthly_bill between 1 and 10000000),
  consumption numeric check (consumption between 1 and 1000000),
  name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  whatsapp text not null check (whatsapp ~ '^[6-9][0-9]{9}$'),
  email text not null,
  city text not null,
  pin text not null check (pin ~ '^[1-9][0-9]{5}$'),
  solution text not null,
  preferred_time text not null,
  message text not null default '',
  quote jsonb,
  source text not null,
  page_url text not null,
  utm jsonb not null default '{}',
  consent_text text not null,
  consent_version text not null,
  consent_at timestamptz not null,
  status public.lead_status not null default 'New',
  notes text not null default '' check (length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  preferred_time text not null,
  source text not null,
  page_url text not null,
  utm jsonb not null default '{}',
  consent_text text not null,
  consent_version text not null,
  consent_at timestamptz not null,
  status public.lead_status not null default 'New',
  notes text not null default '' check (length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lead_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads on delete cascade,
  callback_id uuid references public.callback_requests on delete cascade,
  actor_id uuid,
  status public.lead_status not null,
  notes text not null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(lead_id, callback_id) = 1)
);

create index leads_date on public.leads(created_at desc);
create index leads_status on public.leads(status, created_at desc);
create index callback_date on public.callback_requests(created_at desc);
create index lead_history on public.lead_events(lead_id, created_at desc);
create index callback_history on public.lead_events(callback_id, created_at desc);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null,
  location text,
  capacity_kw numeric check (capacity_kw > 0),
  image_url text not null,
  alt text not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not published or
    concat_ws(' ',title,description,category,location,alt) !~* '\[EDIT\M|\mDRAFT\M|needs expert review'),
  check (not published or (length(trim(alt)) > 0 and length(trim(image_url)) > 0))
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  image_url text not null default '',
  alt text not null default '',
  author text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint post_reviewed check (not published or
    concat_ws(' ',title,excerpt,content,alt,author,seo_title,seo_description) !~*
      '\[EDIT\M|\mDRAFT\M|needs expert review'),
  check (not published or (published_at is not null and length(trim(alt)) > 0
    and length(trim(image_url)) > 0 and length(trim(author)) > 0))
);
create index posts_date on public.posts(published_at desc) where published;

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quote text not null,
  location text,
  published boolean not null default false,
  check (not published or concat_ws(' ',name,quote,location) !~* '\[EDIT\M|\mDRAFT\M|needs expert review'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Public by design. Do not put credentials, private addresses or CRM data here.
create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.seo_meta (
  path text primary key check (path like '/%'),
  title text not null,
  description text not null,
  image_url text,
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  record_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_date on public.audit_log(created_at desc);

-- Instant delivery results. Only references, statuses and provider IDs are retained.
create table public.delivery_log (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads on delete cascade,
  callback_id uuid references public.callback_requests on delete cascade,
  channel text not null check (channel in ('business','customer','whatsapp')),
  state text not null check (state in ('accepted','failed','unconfigured')),
  provider_id text,
  created_at timestamptz not null default now(),
  check (num_nonnulls(lead_id, callback_id) = 1)
);

-- Explicit grants as well as RLS, independent of project default privileges.
do $$
declare t text;
begin
  foreach t in array array['profiles','leads','callback_requests','lead_events',
    'projects','posts','testimonials','site_settings','seo_meta','audit_log','delivery_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
  end loop;
end $$;

grant select on public.profiles, public.leads, public.callback_requests,
  public.lead_events, public.audit_log, public.delivery_log to authenticated;
grant update (status,notes) on public.leads, public.callback_requests to authenticated;
grant insert on public.leads, public.callback_requests, public.delivery_log to service_role;

create policy own_profile on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy private_leads on public.leads for all to authenticated
  using ((select private.staff_role()) in ('admin','editor'));
create policy private_callbacks on public.callback_requests for all to authenticated
  using ((select private.staff_role()) in ('admin','editor'));
create policy private_events on public.lead_events for select to authenticated
  using ((select private.staff_role()) in ('admin','editor'));
create policy admin_audit on public.audit_log for select to authenticated
  using ((select private.staff_role()) = 'admin');
create policy admin_delivery on public.delivery_log for select to authenticated
  using ((select private.staff_role()) = 'admin');

grant select on public.projects, public.posts, public.testimonials,
  public.site_settings, public.seo_meta to anon, authenticated;
grant insert, update, delete on public.projects, public.posts, public.testimonials,
  public.site_settings, public.seo_meta to authenticated;

create policy public_projects on public.projects for select to anon, authenticated using (published);
create policy public_posts on public.posts for select to anon, authenticated
  using (published and published_at <= now());
create policy public_testimonials on public.testimonials for select to anon, authenticated using (published);
create policy public_settings on public.site_settings for select to anon, authenticated using (true);
create policy public_seo on public.seo_meta for select to anon, authenticated using (true);

create function private.stamp_update() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create function private.record_lead_event() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status or new.notes is distinct from old.notes then
    insert into public.lead_events (lead_id, callback_id, actor_id, status, notes) values (
      case when tg_table_name = 'leads' then new.id end,
      case when tg_table_name = 'callback_requests' then new.id end,
      auth.uid(), new.status, new.notes);
  end if;
  return null;
end $$;

-- Capture actor, record and changed column names without duplicating submitted PII.
create function private.audit_change() returns trigger language plpgsql
security definer set search_path = '' as $$
declare
  row_data jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  fields jsonb;
begin
  if tg_op = 'UPDATE' then
    select jsonb_agg(k order by k) into fields
      from jsonb_object_keys(row_data) k
      where k <> 'updated_at' and row_data->k is distinct from to_jsonb(old)->k;
    if fields is null then return null; end if;
  end if;
  insert into public.audit_log (actor_id, action, entity, record_id, details)
    values (auth.uid(), lower(tg_op), tg_table_name,
      coalesce(row_data->>'id', row_data->>'path', row_data->>'key'),
      case when fields is null then '{}'::jsonb else jsonb_build_object('fields',fields) end);
  return null;
end $$;
revoke execute on function private.stamp_update(), private.record_lead_event(),
  private.audit_change() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['projects','posts','testimonials','site_settings','seo_meta'] loop
    execute format('create policy cms on public.%I for all to authenticated
      using ((select private.staff_role()) in (''admin'',''editor''))', t);
  end loop;
  foreach t in array array['leads','callback_requests'] loop
    execute format('create trigger lead_event after insert or update on public.%I
      for each row execute function private.record_lead_event()', t);
  end loop;
  foreach t in array array['leads','callback_requests','projects','posts','testimonials','site_settings','seo_meta'] loop
    execute format('create trigger stamp_update before update on public.%I
      for each row execute function private.stamp_update()', t);
  end loop;
  foreach t in array array['profiles','leads','callback_requests','projects','posts','testimonials','site_settings','seo_meta'] loop
    execute format('create trigger audit_change after insert or update or delete on public.%I
      for each row execute function private.audit_change()', t);
  end loop;
end $$;

-- Sales has aggregate access, with no contact, callback, event or export access.
create function public.lead_metrics() returns jsonb language plpgsql stable
security definer set search_path = '' as $$
begin
  if coalesce(private.staff_role(),'') not in ('admin','editor','sales') then
    raise insufficient_privilege;
  end if;
  return (select jsonb_build_object(
    'total', count(*), 'new', count(*) filter (where status='New'),
    'converted', count(*) filter (where status='Converted')) from public.leads);
end $$;

create function public.record_export(row_count int, resource text) returns void language plpgsql
security definer set search_path = '' as $$
begin
  if coalesce(private.staff_role(),'') not in ('admin','editor') or
    resource not in ('leads','callback_requests') or row_count < 0 or row_count is null then
    raise insufficient_privilege;
  end if;
  insert into public.audit_log(actor_id,action,entity,details)
    values(auth.uid(),'export',resource,jsonb_build_object('count',row_count));
end $$;
revoke all on function public.lead_metrics(), public.record_export(int,text) from public, anon;
grant execute on function public.lead_metrics(), public.record_export(int,text) to authenticated;

-- Atomic across instances and both public endpoints. Keys are HMACs, never raw IPs.
create table private.intake_limits (
  bucket text primary key,
  expires_at timestamptz not null,
  hits int not null
);
alter table private.intake_limits enable row level security;
revoke all on private.intake_limits from public, anon, authenticated;
create index limits_expiry on private.intake_limits(expires_at);
create function public.check_intake_limit(bucket_key text) returns boolean language plpgsql
security definer set search_path = '' as $$
declare
  allowed boolean;
begin
  if bucket_key !~ '^[a-f0-9]{64}$' then raise invalid_parameter_value; end if;
  delete from private.intake_limits where expires_at <= now();
  insert into private.intake_limits(bucket, expires_at, hits)
    values(bucket_key, now() + interval '15 minutes', 1)
    on conflict (bucket) do update set hits = least(private.intake_limits.hits + 1, 6)
    returning hits <= 5 into allowed;
  return allowed;
end $$;
revoke all on function public.check_intake_limit(text) from public, anon, authenticated;
grant execute on function public.check_intake_limit(text) to service_role;

-- Publish only images authorised for public distribution. No overwrite or delete via client.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('media','media',true,5242880,array['image/jpeg','image/png','image/webp','image/avif']);
create policy media_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.staff_role()) in ('admin','editor'));
create policy media_list on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.staff_role()) in ('admin','editor'));
commit;
