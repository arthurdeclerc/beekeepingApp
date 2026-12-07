-- HiveMind 024: editing and deleting a jarring (Story_025, CR-003, ADR005). Run once after 023.
-- Rules:
--   the same checks as jarring (Story_019): kg used <= kg left on the harvest plus what this jarring
--     already used (INV-HONEY-004), jar weight <= kg used (OQ-023), the owner's jar sizes;
--   OQ-030 (Arthur, 2026-12-07): the source harvests stay; only the kg per source changes. To use
--     other harvests, delete the jarring and jar again;
--   a jar line can't go below the jars of that size already removed (Story_022);
--   deleting gives the kg back to the harvests (they are derived) and takes the jars out of the
--     stock; refused while the jarring has removals: undo those first (Story_026);
--   BR-STOCK-001: the same roles as for jarring: the caller may jar every source harvest.
-- Both RPCs lock the jarring first (as remove_jars does), then the harvests in id order (as
-- create_jarring does), so they wait for each other and can't deadlock.

-- BR-STOCK-001: may the caller jar every source harvest of this jarring (as create_jarring asks)?
create function public.can_edit_jarring(p_jarring uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from public.jarring_sources s
    join public.honey_harvests hh on hh.id = s.harvest_id
    where s.jarring_id = p_jarring
      and not public.can_jar_honey(hh.owner_id, hh.apiary_id)
  );
$$;

revoke execute on function public.can_edit_jarring(uuid) from public, anon, authenticated;

-- Locks a jarring for a change and checks that the caller may edit it. Errors: jarring_not_found,
-- not_allowed (42501).
create function public.lock_jarring_for_edit(p_jarring uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.jarrings j where j.id = p_jarring for update;
  if not found then
    raise exception 'jarring_not_found';
  end if;
  if not public.can_edit_jarring(p_jarring) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.lock_jarring_for_edit(uuid) from public, anon, authenticated;

-- Changes a jarring's date, kg per source and jar lines (Story_025). p_sources:
-- [{"harvest_id": uuid, "kg": number}] with exactly the jarring's harvests (OQ-030); p_lines:
-- [{"grams": integer, "count": integer}], a size left out is dropped.
-- Errors: invalid_jarring (shape, other harvests), jarring_not_found, not_allowed (42501),
-- over_remaining (INV-HONEY-004), unknown_jar_size, below_removed (Story_022), over_weight (OQ-023).
create function public.update_jarring(p_jarring uuid, p_jarring_date date, p_sources jsonb, p_lines jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if (select auth.uid()) is null or p_jarring is null or p_jarring_date is null
     or jsonb_typeof(p_sources) is distinct from 'array' or jsonb_array_length(p_sources) = 0
     or jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'invalid_jarring';
  end if;

  -- Every source: a harvest and kg above 0 with at most 2 decimals, each harvest once.
  if exists (
       select 1 from jsonb_to_recordset(p_sources) as s (harvest_id uuid, kg numeric)
       where s.harvest_id is null or s.kg is null or s.kg <= 0 or s.kg <> round(s.kg, 2)
     )
     or (select count(distinct s.harvest_id) from jsonb_to_recordset(p_sources) as s (harvest_id uuid))
        <> jsonb_array_length(p_sources) then
    raise exception 'invalid_jarring';
  end if;

  -- Every line: grams and count above 0, each size once.
  if exists (
       select 1 from jsonb_to_recordset(p_lines) as l (grams integer, count integer)
       where l.grams is null or l.count is null or l.grams <= 0 or l.count <= 0
     )
     or (select count(distinct l.grams) from jsonb_to_recordset(p_lines) as l (grams integer))
        <> jsonb_array_length(p_lines) then
    raise exception 'invalid_jarring';
  end if;

  perform public.lock_jarring_for_edit(p_jarring);
  select j.owner_id into v_owner from public.jarrings j where j.id = p_jarring;

  -- OQ-030: exactly the harvests the jarring already has.
  if (select count(*) from public.jarring_sources s where s.jarring_id = p_jarring) <> jsonb_array_length(p_sources)
     or exists (
       select 1 from jsonb_to_recordset(p_sources) as s (harvest_id uuid)
       where not exists (
         select 1 from public.jarring_sources js where js.jarring_id = p_jarring and js.harvest_id = s.harvest_id
       )
     ) then
    raise exception 'invalid_jarring';
  end if;

  -- Lock the harvests in id order, like create_jarring.
  perform 1 from public.honey_harvests hh
  where hh.id in (select s.harvest_id from public.jarring_sources s where s.jarring_id = p_jarring)
  order by hh.id
  for update;

  -- INV-HONEY-004: what is left on the harvest plus what this jarring used before.
  if exists (
    select 1
    from jsonb_to_recordset(p_sources) as s (harvest_id uuid, kg numeric)
    join public.honey_harvests hh on hh.id = s.harvest_id
    join public.jarring_sources js on js.jarring_id = p_jarring and js.harvest_id = s.harvest_id
    where s.kg > hh.kg - public.harvest_kg_used(hh.id) + js.kg_used
  ) then
    raise exception 'over_remaining';
  end if;

  -- The owner's jar sizes, or a size this jarring already has (a size removed in Settings keeps
  -- its jars, OQ-018).
  if exists (
    select 1 from jsonb_to_recordset(p_lines) as l (grams integer)
    where not exists (select 1 from public.jar_sizes js where js.owner_id = v_owner and js.grams = l.grams)
      and not exists (select 1 from public.jarring_lines jl where jl.jarring_id = p_jarring and jl.grams = l.grams)
  ) then
    raise exception 'unknown_jar_size';
  end if;

  -- Story_022: never fewer jars of a size than were already removed (a size left out counts as 0).
  if exists (
    select 1
    from public.stock_removals r
    where r.jarring_id = p_jarring
    group by r.grams
    having sum(r.count) > coalesce(
      (select l.count from jsonb_to_recordset(p_lines) as l (grams integer, count integer) where l.grams = r.grams), 0)
  ) then
    raise exception 'below_removed';
  end if;

  -- OQ-023: the jars weigh at most the kg used.
  if (select sum(l.count::numeric * l.grams) from jsonb_to_recordset(p_lines) as l (grams integer, count integer))
     > 1000 * (select sum(s.kg) from jsonb_to_recordset(p_sources) as s (kg numeric)) then
    raise exception 'over_weight';
  end if;

  update public.jarrings set jarring_date = p_jarring_date where id = p_jarring;

  update public.jarring_sources js
  set kg_used = s.kg
  from jsonb_to_recordset(p_sources) as s (harvest_id uuid, kg numeric)
  where js.jarring_id = p_jarring and js.harvest_id = s.harvest_id;

  delete from public.jarring_lines jl
  where jl.jarring_id = p_jarring
    and jl.grams not in (select l.grams from jsonb_to_recordset(p_lines) as l (grams integer));

  insert into public.jarring_lines (jarring_id, grams, count)
  select p_jarring, l.grams, l.count from jsonb_to_recordset(p_lines) as l (grams integer, count integer)
  on conflict (jarring_id, grams) do update set count = excluded.count;
end;
$$;

-- Deletes a jarring (Story_025): its kg go back to the harvests, its jars leave the stock.
-- Errors: jarring_not_found, not_allowed (42501), jarring_has_removals (undo them first, Story_026).
create function public.delete_jarring(p_jarring uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or p_jarring is null then
    raise exception 'invalid_jarring';
  end if;
  perform public.lock_jarring_for_edit(p_jarring);
  if exists (select 1 from public.stock_removals r where r.jarring_id = p_jarring) then
    raise exception 'jarring_has_removals';
  end if;
  delete from public.jarrings where id = p_jarring;
end;
$$;

revoke execute on function public.update_jarring(uuid, date, jsonb, jsonb) from public, anon;
revoke execute on function public.delete_jarring(uuid) from public, anon;
grant execute on function public.update_jarring(uuid, date, jsonb, jsonb) to authenticated;
grant execute on function public.delete_jarring(uuid) to authenticated;

-- honey_inventory (023) now also returns, per source, the harvest id and the kg still left on that
-- harvest, and per jarring can_edit, so the edit screen can check the form before saving.
drop function public.honey_inventory();

create function public.honey_inventory()
returns table (
  id uuid,
  owner_id uuid,
  owner_name text,
  jarring_date date,
  honey_type public.honey_type,
  harvest_year integer,
  lines jsonb,
  sources jsonb,
  removals jsonb,
  can_edit boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select j.id, j.owner_id,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as owner_name,
         j.jarring_date, j.honey_type, j.harvest_year,
         (select jsonb_agg(jsonb_build_object('grams', l.grams, 'count', l.count) order by l.grams)
          from public.jarring_lines l
          where l.jarring_id = j.id) as lines,
         (select jsonb_agg(
                   jsonb_build_object(
                     'harvest_id', hh.id,
                     'lot_number', hh.lot_number,
                     'hive_name', hh.hive_name,
                     'hive_deleted', hh.hive_id is null,
                     'apiary_id', hh.apiary_id,
                     'apiary_name', hh.apiary_name,
                     'kg_used', s.kg_used,
                     'kg_left', hh.kg - public.harvest_kg_used(hh.id)
                   ) order by hh.lot_number)
          from public.jarring_sources s
          join public.honey_harvests hh on hh.id = s.harvest_id
          where s.jarring_id = j.id) as sources,
         coalesce(
           (select jsonb_agg(
                     jsonb_build_object(
                       'id', r.id,
                       'grams', r.grams,
                       'count', r.count,
                       'reason', r.reason,
                       'removed_by_name', case when r.removed_by is null then 'Former member'
                         else coalesce(nullif(btrim(rp.display_name), ''), ru.email, 'Former member') end,
                       'removed_at', r.removed_at
                     ) order by r.removed_at desc)
            from public.stock_removals r
            left join public.profiles rp on rp.user_id = r.removed_by
            left join auth.users ru on ru.id = r.removed_by
            where r.jarring_id = j.id),
           '[]'::jsonb) as removals,
         public.can_edit_jarring(j.id) as can_edit
  from public.jarrings j
  left join public.profiles p on p.user_id = j.owner_id
  left join auth.users u on u.id = j.owner_id
  where public.can_manage_jarring(j.id)
  order by j.jarring_date desc, j.created_at desc;
$$;

revoke execute on function public.honey_inventory() from public, anon;
grant execute on function public.honey_inventory() to authenticated;
