-- =====================================================================
--  Review comments that match each client's business
--  Run this once in Supabase → SQL Editor, AFTER 0001, 0002, 0003 and 0004.
--
--   * Adds two optional client fields: business type, and products / services.
--   * resolve_card() also returns them, so the card page can show comments
--     that fit that business.
--
--  Nothing is deleted. Card links do not change, so printed cards keep working.
-- =====================================================================

begin;

alter table public.clients add column if not exists business_type text;
alter table public.clients add column if not exists products      text;

-- The dashboard may only write the columns it has been given, so allow the two new ones.
grant insert (business_type, products) on public.clients to authenticated;
grant update (business_type, products) on public.clients to authenticated;

-- The returned columns change, so the function has to be dropped and made again.
-- It all happens in one transaction: a scan never finds the function missing.
drop function if exists public.resolve_card(text);

create function public.resolve_card(p_slug text)
returns table (business_name text, logo_url text, is_active boolean, destination text, is_unassigned boolean, business_type text, products text)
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
    return query select null::text, null::text, false, null::text, true, null::text, null::text;
    return;
  end if;

  select * into c from public.clients where id = k.client_id;
  if not found then
    return query select null::text, null::text, false, null::text, true, null::text, null::text;
    return;
  end if;

  return query select c.business_name, c.logo_url, (c.google_review_url is not null), c.google_review_url, false, c.business_type, c.products;
end $$;

revoke execute on function public.resolve_card(text) from public;
grant  execute on function public.resolve_card(text) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
