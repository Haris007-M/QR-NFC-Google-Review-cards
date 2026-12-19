-- =====================================================================
--  Simple client records (no subscriptions for now)
--  Run this once in Supabase → SQL Editor, AFTER 0001 and 0002.
--
--  What it does:
--   * Every client field becomes optional (name, phone, e-mail, link…).
--   * A card now redirects as soon as it is assigned to a client that has a
--     Google Review link. There is no payment / due-date / status check.
--   * The hourly "expire subscriptions" job is switched off.
--   * Adds two small, fast helper functions for the Cards page.
--
--  Nothing is deleted: the old payments / status columns and functions stay
--  in the database, unused, so subscriptions can be added back later.
-- =====================================================================

-- ---------- Stop the automatic expiry job ----------
select cron.unschedule(jobid) from cron.job where jobname = 'expire-subscriptions';

-- ---------- Make every client field optional ----------
alter table public.clients alter column business_name     drop not null;
alter table public.clients alter column owner_name        drop not null;
alter table public.clients alter column phone             drop not null;
alter table public.clients alter column google_review_url drop not null;

-- Faster client list (newest first).
create index if not exists clients_created_idx on public.clients (created_at desc);

-- ---------- Public card lookup: no subscription check ----------
-- Same return columns as before, so the live site keeps working while you deploy.
-- Only the card row is updated (one write per scan); the client is just read.
create or replace function public.resolve_card(p_slug text)
returns table (business_name text, logo_url text, is_active boolean, destination text, is_unassigned boolean)
language plpgsql security definer
set search_path = public
as $$
declare
  k public.cards;
  c public.clients;
begin
  update public.cards
     set visit_count = visit_count + 1, last_visit_at = now()
   where slug = lower(trim(p_slug))
  returning * into k;

  if not found then
    return;
  end if;

  if k.client_id is null then
    return query select null::text, null::text, false, null::text, true;
    return;
  end if;

  select * into c from public.clients where id = k.client_id;
  if not found then
    return query select null::text, null::text, false, null::text, true;
    return;
  end if;

  return query select c.business_name, c.logo_url, (c.google_review_url is not null), c.google_review_url, false;
end $$;

revoke execute on function public.resolve_card(text) from public;
grant  execute on function public.resolve_card(text) to anon, authenticated;

-- ---------- Cards page overview ----------
-- One cheap query instead of downloading every card row (the API caps a plain
-- select at 1000 rows, which made the old counts wrong for big batches).
-- Runs as the signed-in admin, so row level security still applies.
create or replace function public.card_overview()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'total',      count(*),
    'unassigned', count(*) filter (where client_id is null),
    'scans',      coalesce(sum(visit_count), 0),
    'batches',    coalesce((select jsonb_agg(b order by b desc)
                              from (select distinct batch as b from public.cards where batch is not null) s), '[]'::jsonb)
  )
  from public.cards
$$;

revoke execute on function public.card_overview() from public, anon;
grant  execute on function public.card_overview() to authenticated;

-- Make the API pick up the new functions immediately.
notify pgrst, 'reload schema';
