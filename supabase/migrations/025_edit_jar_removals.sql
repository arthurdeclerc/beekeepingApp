-- HiveMind 025: editing and undoing a jar removal (Story_026, CR-003, ADR005). Run once after 024.
-- Rules:
--   INV-STOCK-001: a new count must not exceed the jars of that size left in the jarring plus this
--     removal's own count;
--   the jar size of a removal stays; only the count and the reason change;
--   undoing deletes the removal, so its jars are back in the stock (the stock is derived, ADR005);
--   BR-STOCK-001: the same roles as for removing jars (can_manage_jarring, migration 023).
-- Both RPCs lock the removal's jarring, like remove_jars, so a removal and an edit can't both take
-- the last jars.

-- Locks the jarring of a removal and checks the caller's role. Returns the jarring id.
-- Errors: removal_not_found, not_allowed (42501).
create function public.lock_removal_jarring(p_removal uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jarring uuid;
begin
  select r.jarring_id into v_jarring from public.stock_removals r where r.id = p_removal;
  if v_jarring is null then
    raise exception 'removal_not_found';
  end if;
  perform 1 from public.jarrings j where j.id = v_jarring for update;
  if not public.can_manage_jarring(v_jarring) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return v_jarring;
end;
$$;

revoke execute on function public.lock_removal_jarring(uuid) from public, anon, authenticated;

-- Changes the count and reason of a removal (Story_026).
-- Errors: invalid_removal (shape), removal_not_found, not_allowed (42501), over_stock (INV-STOCK-001).
create function public.update_jar_removal(p_removal uuid, p_count integer, p_reason public.removal_reason)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jarring uuid;
  v_grams integer;
begin
  if (select auth.uid()) is null or p_removal is null or p_count is null or p_reason is null or p_count <= 0 then
    raise exception 'invalid_removal';
  end if;

  v_jarring := public.lock_removal_jarring(p_removal);
  select r.grams into v_grams from public.stock_removals r where r.id = p_removal;

  -- INV-STOCK-001: the jars of that size minus the other removals of it.
  if p_count > (select l.count from public.jarring_lines l where l.jarring_id = v_jarring and l.grams = v_grams)
               - (select coalesce(sum(r.count), 0) from public.stock_removals r
                  where r.jarring_id = v_jarring and r.grams = v_grams and r.id <> p_removal) then
    raise exception 'over_stock';
  end if;

  update public.stock_removals set count = p_count, reason = p_reason where id = p_removal;
end;
$$;

-- Undoes a removal (Story_026): its jars are back in the stock.
-- Errors: removal_not_found, not_allowed (42501).
create function public.delete_jar_removal(p_removal uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or p_removal is null then
    raise exception 'invalid_removal';
  end if;
  perform public.lock_removal_jarring(p_removal);
  delete from public.stock_removals where id = p_removal;
end;
$$;

revoke execute on function public.update_jar_removal(uuid, integer, public.removal_reason) from public, anon;
revoke execute on function public.delete_jar_removal(uuid) from public, anon;
grant execute on function public.update_jar_removal(uuid, integer, public.removal_reason) to authenticated;
grant execute on function public.delete_jar_removal(uuid) to authenticated;
