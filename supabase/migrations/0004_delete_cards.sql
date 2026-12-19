-- =====================================================================
--  Delete cards from the dashboard
--  Run this once in Supabase → SQL Editor, AFTER 0001, 0002 and 0003.
--
--   * delete_card()   removes one BLANK card (a card that belongs to a client
--                     must be unassigned first, so you can't lose one by accident).
--   * delete_client() removes a client. You choose what happens to their cards:
--                     keep them as blank cards (default) or delete them too.
--
--  Card numbers (RC-0001, RC-0002 …) are never reused. After a delete there is a
--  gap in the numbering — that is intended: a printed card keeps its number for good.
-- =====================================================================

create or replace function public.delete_card(p_card_id uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
declare k public.cards;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select * into k from public.cards where id = p_card_id for update;
  if not found then
    raise exception 'Card not found';
  end if;
  if k.client_id is not null then
    raise exception 'Card % belongs to a client. Unassign it first.', k.code;
  end if;

  delete from public.cards where id = p_card_id;
end $$;

-- Returns how many cards were deleted along with the client.
create or replace function public.delete_client(p_client_id uuid, p_delete_cards boolean default false)
returns integer
language plpgsql security definer
set search_path = public
as $$
declare n integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.clients where id = p_client_id) then
    raise exception 'Client not found';
  end if;

  if p_delete_cards then
    delete from public.cards where client_id = p_client_id;
    get diagnostics n = row_count;
  end if;

  -- Any cards left become blank (cards.client_id is "on delete set null").
  delete from public.clients where id = p_client_id;
  return n;
end $$;

revoke execute on function public.delete_card(uuid)           from public, anon;
revoke execute on function public.delete_client(uuid, boolean) from public, anon;
grant  execute on function public.delete_card(uuid)           to authenticated;
grant  execute on function public.delete_client(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
