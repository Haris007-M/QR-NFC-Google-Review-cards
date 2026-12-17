-- =====================================================================
--  NFC + QR Google Review Cards — database schema
--  Run this whole file once in Supabase → SQL Editor → New query → Run.
--  It is safe to re-run on an empty project.
-- =====================================================================

-- ---------- Extensions ----------
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron;

-- ---------- Types ----------
do $$ begin
  create type public.client_status as enum ('pending', 'active', 'deactivated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_type as enum ('setup', 'monthly');
exception when duplicate_object then null; end $$;

-- ---------- Helpers ----------

-- Today's date in Pakistan (all due dates are calendar dates in PKT).
create or replace function public.pk_today()
returns date
language sql stable
as $$ select (now() at time zone 'Asia/Karachi')::date $$;

-- Short, unambiguous, URL-safe id for the card link (e.g. "k7m2p9xa").
create or replace function public.generate_slug()
returns text
language sql volatile
set search_path = public, extensions
as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', (get_byte(b, i) % 31) + 1, 1), '')
  from (select extensions.gen_random_bytes(8) as b) x, generate_series(0, 7) as i
$$;

-- ---------- Tables ----------

-- Only users listed here can use the admin dashboard.
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;

create table if not exists public.clients (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique default public.generate_slug()
                    check (slug ~ '^[a-z0-9-]{4,40}$'),
  business_name     text not null check (length(trim(business_name)) > 0),
  owner_name        text not null check (length(trim(owner_name)) > 0),
  phone             text not null check (length(trim(phone)) > 0),
  email             text,
  logo_url          text,
  google_review_url text not null check (google_review_url ~* '^https://'),
  notes             text,
  status            public.client_status not null default 'pending',
  setup_fee_paid    boolean not null default false,
  registration_date date not null default public.pk_today(),
  last_payment_date date,
  next_due_date     date,
  visit_count       bigint not null default 0,
  last_visit_at     timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists clients_status_idx   on public.clients (status);
create index if not exists clients_due_date_idx on public.clients (next_due_date);

-- Full payment history. Never overwritten. client_name is a snapshot so the
-- history survives even if a client is later deleted.
create table if not exists public.payments (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid references public.clients (id) on delete set null,
  client_name  text not null,
  type         public.payment_type not null,
  amount       integer not null check (amount > 0),
  method       text,
  reference    text,
  period_start date,
  period_end   date,
  paid_on      date not null default public.pk_today(),
  recorded_by  uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists payments_client_idx  on public.payments (client_id, created_at desc);
create index if not exists payments_paid_on_idx on public.payments (paid_on desc);

-- Audit trail of every status change (manual and automatic).
create table if not exists public.client_status_events (
  id          bigint generated always as identity primary key,
  client_id   uuid not null references public.clients (id) on delete cascade,
  from_status public.client_status,
  to_status   public.client_status not null,
  reason      text not null,
  actor       uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists status_events_client_idx on public.client_status_events (client_id, created_at desc);

-- updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists clients_touch_updated_at on public.clients;
create trigger clients_touch_updated_at
before update on public.clients
for each row execute function public.touch_updated_at();

-- ---------- Row Level Security ----------
alter table public.admin_users          enable row level security;
alter table public.clients              enable row level security;
alter table public.payments             enable row level security;
alter table public.client_status_events enable row level security;

drop policy if exists "admins manage clients" on public.clients;
create policy "admins manage clients" on public.clients
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins read payments" on public.payments;
create policy "admins read payments" on public.payments
  for select to authenticated using (public.is_admin());

drop policy if exists "admins read status events" on public.client_status_events;
create policy "admins read status events" on public.client_status_events
  for select to authenticated using (public.is_admin());

-- admin_users has RLS on and no policies: nobody can read/write it through the API.

-- ---------- Privileges ----------
-- Start from nothing, then grant only what the dashboard needs.
revoke all on public.admin_users, public.clients, public.payments, public.client_status_events
  from anon, authenticated;

-- Admins may edit profile fields directly. Status, payment dates, slug and
-- visit counters can ONLY change through the functions below.
grant select, delete on public.clients to authenticated;
grant insert (business_name, owner_name, phone, email, logo_url, google_review_url, notes)
  on public.clients to authenticated;
grant update (business_name, owner_name, phone, email, logo_url, google_review_url, notes)
  on public.clients to authenticated;

-- Payments and status events are read-only through the API (written by functions).
grant select on public.payments, public.client_status_events to authenticated;

-- ---------- Atomic operations ----------

-- Record a confirmed payment and activate / extend the subscription.
-- Everything happens in one transaction with the client row locked.
create or replace function public.confirm_payment(
  p_client_id         uuid,
  p_method            text    default null,
  p_reference         text    default null,
  p_include_setup_fee boolean default false
)
returns public.clients
language plpgsql security definer
set search_path = public
as $$
declare
  k_monthly constant integer := 500;   -- PKR, keep in sync with src/lib/config.ts
  k_setup   constant integer := 1000;  -- PKR
  c         public.clients;
  v_old     public.client_status;
  v_today   date := public.pk_today();
  v_start   date;
  v_end     date;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select * into c from public.clients where id = p_client_id for update;
  if not found then
    raise exception 'Client not found';
  end if;
  v_old := c.status;

  -- Guard against double submission.
  if exists (
    select 1 from public.payments
    where client_id = p_client_id and type = 'monthly'
      and created_at > now() - interval '2 minutes'
  ) then
    raise exception 'A payment for this client was recorded less than 2 minutes ago. Refresh the page and check the history before recording another.';
  end if;

  -- Paying early while still active extends from the current due date,
  -- otherwise the new month starts today.
  if c.status = 'active' and c.next_due_date is not null and c.next_due_date >= v_today then
    v_start := c.next_due_date;
  else
    v_start := v_today;
  end if;
  v_end := (v_start + interval '1 month')::date;

  if p_include_setup_fee and not c.setup_fee_paid then
    insert into public.payments (client_id, client_name, type, amount, method, reference, paid_on, recorded_by)
    values (c.id, c.business_name, 'setup', k_setup, nullif(trim(p_method), ''), nullif(trim(p_reference), ''), v_today, auth.uid());
  end if;

  insert into public.payments (client_id, client_name, type, amount, method, reference, period_start, period_end, paid_on, recorded_by)
  values (c.id, c.business_name, 'monthly', k_monthly, nullif(trim(p_method), ''), nullif(trim(p_reference), ''), v_start, v_end, v_today, auth.uid());

  update public.clients
     set status            = 'active',
         last_payment_date = v_today,
         next_due_date     = v_end,
         setup_fee_paid    = setup_fee_paid or (p_include_setup_fee is true)
   where id = p_client_id
  returning * into c;

  if v_old <> 'active' then
    insert into public.client_status_events (client_id, from_status, to_status, reason, actor)
    values (c.id, v_old, 'active', 'Payment confirmed', auth.uid());
  end if;

  return c;
end $$;

-- Manually deactivate a client.
create or replace function public.deactivate_client(p_client_id uuid, p_reason text default null)
returns public.clients
language plpgsql security definer
set search_path = public
as $$
declare
  c     public.clients;
  v_old public.client_status;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select * into c from public.clients where id = p_client_id for update;
  if not found then
    raise exception 'Client not found';
  end if;
  if c.status = 'deactivated' then
    raise exception 'Client is already deactivated';
  end if;
  v_old := c.status;

  update public.clients set status = 'deactivated' where id = p_client_id returning * into c;

  insert into public.client_status_events (client_id, from_status, to_status, reason, actor)
  values (c.id, v_old, 'deactivated', coalesce(nullif(trim(p_reason), ''), 'Manually deactivated'), auth.uid());

  return c;
end $$;

-- Deactivate every active client whose due date has passed (run by pg_cron).
-- A client due on 17 Jan stays active all of 17 Jan and is deactivated on 18 Jan.
create or replace function public.expire_subscriptions()
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  n integer;
begin
  with expired as (
    update public.clients
       set status = 'deactivated'
     where status = 'active'
       and next_due_date is not null
       and next_due_date < public.pk_today()
    returning id
  ), logged as (
    insert into public.client_status_events (client_id, from_status, to_status, reason)
    select id, 'active', 'deactivated', 'Subscription expired (automatic)' from expired
    returning 1
  )
  select count(*) into n from logged;
  return n;
end $$;

-- Public card lookup used by yourdomain.com/r/<slug>.
-- Counts the visit and returns the destination ONLY if the subscription is live.
-- The due date is checked here too, so an overdue card stops redirecting even
-- before the hourly cron job has run.
create or replace function public.resolve_card(p_slug text)
returns table (business_name text, logo_url text, is_active boolean, destination text)
language plpgsql security definer
set search_path = public
as $$
declare
  c        public.clients;
  v_active boolean;
begin
  update public.clients
     set visit_count = visit_count + 1, last_visit_at = now()
   where slug = lower(trim(p_slug))
  returning * into c;

  if not found then
    return;
  end if;

  v_active := c.status = 'active' and c.next_due_date is not null and c.next_due_date >= public.pk_today();

  return query select c.business_name, c.logo_url, v_active,
                      case when v_active then c.google_review_url end;
end $$;

-- Function permissions
revoke execute on function public.confirm_payment(uuid, text, text, boolean) from public, anon;
revoke execute on function public.deactivate_client(uuid, text)             from public, anon;
revoke execute on function public.expire_subscriptions()                    from public, anon, authenticated;
revoke execute on function public.resolve_card(text)                        from public;
revoke execute on function public.is_admin()                                from public, anon;

grant execute on function public.confirm_payment(uuid, text, text, boolean) to authenticated;
grant execute on function public.deactivate_client(uuid, text)             to authenticated;
grant execute on function public.resolve_card(text)                        to anon, authenticated;
grant execute on function public.is_admin()                                to authenticated;

-- ---------- Scheduled expiry (pg_cron) ----------
-- Runs every hour at :05. Idempotent: it only touches clients that are past due.
select cron.unschedule(jobid) from cron.job where jobname = 'expire-subscriptions';
select cron.schedule('expire-subscriptions', '5 * * * *', $$select public.expire_subscriptions()$$);

-- ---------- Logo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "admins read logos" on storage.objects;
create policy "admins read logos" on storage.objects
  for select to authenticated
  using (bucket_id = 'logos' and public.is_admin());

drop policy if exists "admins upload logos" on storage.objects;
create policy "admins upload logos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'logos' and public.is_admin());

drop policy if exists "admins update logos" on storage.objects;
create policy "admins update logos" on storage.objects
  for update to authenticated
  using (bucket_id = 'logos' and public.is_admin());

drop policy if exists "admins delete logos" on storage.objects;
create policy "admins delete logos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'logos' and public.is_admin());
