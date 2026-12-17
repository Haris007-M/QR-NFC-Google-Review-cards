-- =====================================================================
--  Bulk pre-printed cards
--  Run this once in Supabase → SQL Editor, AFTER 0001_init.sql.
--
--  A "card" is a printed QR code / NFC chip with its own permanent link.
--  Cards can be generated in bulk BEFORE any client exists, and assigned
--  to a client later. A client can have one or several cards.
--  Existing clients keep their current links (they are moved into cards).
-- =====================================================================

create sequence if not exists public.card_code_seq;

create or replace function public.next_card_code()
returns text
language plpgsql volatile
as $$
declare n bigint := nextval('public.card_code_seq');
begin
  return 'RC-' || lpad(n::text, greatest(4, length(n::text)), '0');
end $$;

create table if not exists public.cards (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique default public.next_card_code(),
  slug          text not null unique default public.generate_slug()
                check (slug ~ '^[a-z0-9-]{4,40}$'),
  batch         text,
  client_id     uuid references public.clients (id) on delete set null,
  assigned_at   timestamptz,
  visit_count   bigint not null default 0,
  last_visit_at timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists cards_client_idx on public.cards (client_id);
create index if not exists cards_batch_idx  on public.cards (batch);

-- Move each existing client's link into the cards table (keeps printed cards working).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'clients' and column_name = 'slug'
  ) then
    insert into public.cards (slug, client_id, assigned_at, visit_count, last_visit_at, batch)
    select slug, id, created_at, visit_count, last_visit_at, 'Existing clients'
    from public.clients
    order by created_at
    on conflict (slug) do nothing;

    alter table public.clients drop column slug;
  end if;
end $$;

-- ---------- Row Level Security ----------
alter table public.cards enable row level security;

drop policy if exists "admins read cards" on public.cards;
create policy "admins read cards" on public.cards
  for select to authenticated using (public.is_admin());

revoke all on public.cards from anon, authenticated;
grant select on public.cards to authenticated;
revoke all on sequence public.card_code_seq from anon, authenticated;

-- ---------- Functions ----------

-- Create a batch of blank cards (1 to 500 at a time).
create or replace function public.generate_cards(p_count integer, p_batch text default null)
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  v_batch text := coalesce(nullif(trim(p_batch), ''), 'Batch ' || to_char(now() at time zone 'Asia/Karachi', 'YYYY-MM-DD HH24:MI'));
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_count is null or p_count < 1 or p_count > 500 then
    raise exception 'Choose between 1 and 500 cards at a time';
  end if;

  insert into public.cards (batch)
  select v_batch from generate_series(1, p_count);

  return p_count;
end $$;

-- Attach an unassigned card to a client.
create or replace function public.assign_card(p_card_id uuid, p_client_id uuid)
returns public.cards
language plpgsql security definer
set search_path = public
as $$
declare k public.cards;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.clients where id = p_client_id) then
    raise exception 'Client not found';
  end if;

  select * into k from public.cards where id = p_card_id for update;
  if not found then raise exception 'Card not found'; end if;
  if k.client_id is not null then
    raise exception 'Card % is already assigned to a client. Unassign it first.', k.code;
  end if;

  update public.cards set client_id = p_client_id, assigned_at = now()
   where id = p_card_id returning * into k;
  return k;
end $$;

-- Detach a card from its client (the card becomes blank and reusable).
create or replace function public.unassign_card(p_card_id uuid)
returns public.cards
language plpgsql security definer
set search_path = public
as $$
declare k public.cards;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.cards set client_id = null, assigned_at = null
   where id = p_card_id returning * into k;
  if not found then raise exception 'Card not found'; end if;
  return k;
end $$;

-- Make one brand-new card and assign it to a client in a single step.
create or replace function public.create_card_for_client(p_client_id uuid)
returns public.cards
language plpgsql security definer
set search_path = public
as $$
declare k public.cards;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.clients where id = p_client_id) then
    raise exception 'Client not found';
  end if;

  insert into public.cards (client_id, assigned_at, batch)
  values (p_client_id, now(), 'Single card')
  returning * into k;
  return k;
end $$;

-- Public lookup used by yourdomain.com/r/<slug>. Replaces the version from 0001.
drop function if exists public.resolve_card(text);

create or replace function public.resolve_card(p_slug text)
returns table (business_name text, logo_url text, is_active boolean, destination text, is_unassigned boolean)
language plpgsql security definer
set search_path = public
as $$
declare
  k        public.cards;
  c        public.clients;
  v_active boolean;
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

  update public.clients
     set visit_count = visit_count + 1, last_visit_at = now()
   where id = k.client_id
  returning * into c;

  if not found then
    return query select null::text, null::text, false, null::text, true;
    return;
  end if;

  v_active := c.status = 'active' and c.next_due_date is not null and c.next_due_date >= public.pk_today();

  return query select c.business_name, c.logo_url, v_active,
                      case when v_active then c.google_review_url end, false;
end $$;

-- Function permissions
revoke execute on function public.generate_cards(integer, text)    from public, anon;
revoke execute on function public.assign_card(uuid, uuid)          from public, anon;
revoke execute on function public.unassign_card(uuid)              from public, anon;
revoke execute on function public.create_card_for_client(uuid)     from public, anon;
revoke execute on function public.resolve_card(text)               from public;

grant execute on function public.generate_cards(integer, text)  to authenticated;
grant execute on function public.assign_card(uuid, uuid)        to authenticated;
grant execute on function public.unassign_card(uuid)            to authenticated;
grant execute on function public.create_card_for_client(uuid)   to authenticated;
grant execute on function public.resolve_card(text)             to anon, authenticated;
