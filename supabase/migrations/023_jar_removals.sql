-- HiveMind 023: removing jars from a jarring (Story_022, CR-003, ADR005). Run once after 022.
-- Rules:
--   OQ-019 superseded (Arthur, 2026-12-05): a removal always comes from one jarring, so its lots
--     and hives stay known;
--   INV-STOCK-001, per jarring and jar size: never remove more jars than that jarring still has of
--     that size;
--   reasons: sold, gift, own use, broken;
--   BR-STOCK-001: the jarring's owner, or a contributor+ of one of its source apiaries (the same
--     users who see the jarring in the inventory); read-only never;
--   the stock is never stored: jars left = jar lines - removals (ADR005).
-- Removals are only written through remove_jars, which locks the jarring so two removals at once
-- can never take more jars than it holds.

create type public.removal_reason as enum ('sold', 'gift', 'own_use', 'broken');

-- grams is one of the jarring's line sizes (checked by remove_jars). Cascade with the jarring:
-- deleting a jarring with removals is refused by its RPC (Story_025); the cascade only matters
-- when the owner's account is deleted.
create table public.stock_removals (
  id         uuid primary key default gen_random_uuid(),
  jarring_id uuid not null references public.jarrings (id) on delete cascade,
  grams      integer not null check (grams > 0),
  count      integer not null check (count > 0),
  reason     public.removal_reason not null,
  removed_by uuid default auth.uid() references auth.users (id) on delete set null,
  removed_at timestamptz not null default now()
);

create index stock_removals_jarring_id_idx on public.stock_removals (jarring_id);
create index stock_removals_removed_by_idx on public.stock_removals (removed_by);

-- Reading: the owner, like the other jarring tables; members read through honey_inventory.
alter table public.stock_removals enable row level security;

create policy "owners read their stock removals" on public.stock_removals
  for select to authenticated
  using (exists (select 1 from public.jarrings j where j.id = jarring_id and j.owner_id = (select auth.uid())));

grant select on public.stock_removals to authenticated;

-- BR-STOCK-001/002: the jarring's owner, or a contributor+ of one of its source apiaries. The same
-- check decides who sees a jarring (honey_inventory) and who may change its stock (Story_022).
create function public.can_manage_jarring(p_jarring uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.jarrings j where j.id = p_jarring and j.owner_id = (select auth.uid()))
      or exists (
        select 1
        from public.jarring_sources s
        join public.honey_harvests hh on hh.id = s.harvest_id
        where s.jarring_id = p_jarring
          and public.apiary_role_of(hh.apiary_id) in ('owner', 'administrator', 'contributor')
      );
$$;

revoke execute on function public.can_manage_jarring(uuid) from public, anon, authenticated;

-- Takes p_count jars of p_grams out of one jarring (Story_022). Returns the new removal id.
-- Errors: invalid_removal (shape), jarring_not_found, not_allowed (42501), unknown_jar_size (not a
-- size of this jarring), over_stock (INV-STOCK-001).
create function public.remove_jars(p_jarring uuid, p_grams integer, p_count integer, p_reason public.removal_reason)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_line_count integer;
  v_removed integer;
  v_removal uuid;
begin
  if (select auth.uid()) is null or p_jarring is null or p_grams is null or p_count is null
     or p_reason is null or p_count <= 0 then
    raise exception 'invalid_removal';
  end if;

  -- Lock the jarring: a second removal from it waits here and then sees the jars this one took.
  perform 1 from public.jarrings j where j.id = p_jarring for update;
  if not found then
    raise exception 'jarring_not_found';
  end if;

  if not public.can_manage_jarring(p_jarring) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select l.count into v_line_count
  from public.jarring_lines l
  where l.jarring_id = p_jarring and l.grams = p_grams;
  if v_line_count is null then
    raise exception 'unknown_jar_size';
  end if;

  -- INV-STOCK-001: per jarring and size, never more than the jars left.
  select coalesce(sum(r.count), 0) into v_removed
  from public.stock_removals r
  where r.jarring_id = p_jarring and r.grams = p_grams;
  if p_count > v_line_count - v_removed then
    raise exception 'over_stock';
  end if;

  insert into public.stock_removals (jarring_id, grams, count, reason, removed_by)
  values (p_jarring, p_grams, p_count, p_reason, (select auth.uid()))
  returning id into v_removal;

  return v_removal;
end;
$$;

revoke execute on function public.remove_jars(uuid, integer, integer, public.removal_reason) from public, anon;
grant execute on function public.remove_jars(uuid, integer, integer, public.removal_reason) to authenticated;

-- honey_inventory (021) now also returns each jarring's removals, newest first, with who removed
-- them ("Former member" once that account is gone), and uses can_manage_jarring for visibility.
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
  removals jsonb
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
                     'lot_number', hh.lot_number,
                     'hive_name', hh.hive_name,
                     'hive_deleted', hh.hive_id is null,
                     'apiary_id', hh.apiary_id,
                     'apiary_name', hh.apiary_name,
                     'kg_used', s.kg_used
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
           '[]'::jsonb) as removals
  from public.jarrings j
  left join public.profiles p on p.user_id = j.owner_id
  left join auth.users u on u.id = j.owner_id
  where public.can_manage_jarring(j.id)
  order by j.jarring_date desc, j.created_at desc;
$$;

revoke execute on function public.honey_inventory() from public, anon;
grant execute on function public.honey_inventory() to authenticated;
