-- HiveMind 020: jarring honey from one or more harvests (Story_019, CAP-011, ADR005). Run once after 019.
-- Rules:
--   INV-HONEY-003: all harvests of a jarring have the same owner, honey type and harvest year
--     (they may come from different apiaries);
--   INV-HONEY-004: kg used per harvest <= its remaining kg (harvest kg - kg used before);
--   OQ-023: the jars (sum of count x grams) weigh at most the kg used; less is allowed;
--   BR-STOCK-001: the harvest's owner, or a contributor+ of the harvest's apiary, may jar it;
--   only the owner's jar sizes can be filled (Story_018);
--   a harvest that is (partly) in jars can no longer be deleted, its kg can't drop below the kg
--     used and its honey type and year stay fixed (Arthur, 2026-12-04);
--   the stock is never stored: it is derived from these rows (ADR005, Story_020).
-- Jarrings are only written through create_jarring, which locks the source harvests so two users
-- jarring the same harvest at once can never use more than it holds.

create table public.jarrings (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  jarring_date date not null,
  honey_type   public.honey_type not null,
  harvest_year integer not null,
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index jarrings_owner_id_idx on public.jarrings (owner_id);
create index jarrings_created_by_idx on public.jarrings (created_by);

-- harvest_id has no "on delete": a harvest with jars can't be deleted. Deferred to commit, because
-- deleting an account removes its harvests before the cascade has removed its jarrings.
create table public.jarring_sources (
  jarring_id uuid not null references public.jarrings (id) on delete cascade,
  harvest_id uuid not null references public.honey_harvests (id) deferrable initially deferred,
  kg_used    numeric(5, 2) not null check (kg_used > 0),
  primary key (jarring_id, harvest_id)
);

create index jarring_sources_harvest_id_idx on public.jarring_sources (harvest_id);

-- grams, not a link to jar_sizes: removing a size keeps the stock of that size (OQ-018).
create table public.jarring_lines (
  jarring_id uuid not null references public.jarrings (id) on delete cascade,
  grams      integer not null check (grams > 0),
  count      integer not null check (count > 0),
  primary key (jarring_id, grams)
);

-- Reading: the owner for now; Story_020 (inventory) adds contributor+ members.
alter table public.jarrings enable row level security;
alter table public.jarring_sources enable row level security;
alter table public.jarring_lines enable row level security;

create policy "owners read their jarrings" on public.jarrings
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "owners read their jarring sources" on public.jarring_sources
  for select to authenticated
  using (exists (select 1 from public.jarrings j where j.id = jarring_id and j.owner_id = (select auth.uid())));

create policy "owners read their jarring lines" on public.jarring_lines
  for select to authenticated
  using (exists (select 1 from public.jarrings j where j.id = jarring_id and j.owner_id = (select auth.uid())));

grant select on public.jarrings, public.jarring_sources, public.jarring_lines to authenticated;

-- BR-STOCK-001: may the caller jar a harvest with this owner and apiary? After the apiary is
-- deleted (apiary_id null) only the owner can.
create function public.can_jar_honey(p_owner uuid, p_apiary uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_owner = (select auth.uid())
      or coalesce(public.apiary_role_of(p_apiary) in ('owner', 'administrator', 'contributor'), false);
$$;

-- kg of a harvest that is already in jars.
create function public.harvest_kg_used(p_harvest uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(js.kg_used), 0) from public.jarring_sources js where js.harvest_id = p_harvest;
$$;

revoke execute on function public.can_jar_honey(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.harvest_kg_used(uuid) from public, anon, authenticated;

-- The harvests the caller may jar that still have honey left, with the owner's name for users who
-- jar for more than one owner. security definer: remaining kg needs all jarrings of the harvest.
create function public.jarrable_harvests()
returns table (
  id uuid,
  lot_number text,
  honey_type public.honey_type,
  harvest_year integer,
  harvest_date date,
  kg numeric,
  remaining_kg numeric,
  hive_name text,
  apiary_name text,
  owner_id uuid,
  owner_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select h.*
  from (
    select hh.id, hh.lot_number, hh.honey_type,
           extract(year from hh.harvest_date)::integer as harvest_year,
           hh.harvest_date, hh.kg,
           hh.kg - public.harvest_kg_used(hh.id) as remaining_kg,
           hh.hive_name, hh.apiary_name, hh.owner_id,
           coalesce(nullif(btrim(p.display_name), ''), u.email) as owner_name
    from public.honey_harvests hh
    left join public.profiles p on p.user_id = hh.owner_id
    left join auth.users u on u.id = hh.owner_id
    where public.can_jar_honey(hh.owner_id, hh.apiary_id)
  ) as h
  where h.remaining_kg > 0
  order by h.harvest_date, h.lot_number;
$$;

-- An owner's jar sizes, for a user who may jar at least one of that owner's harvests (jarring
-- offers the owner's sizes, Story_018).
create function public.jar_sizes_of(p_owner uuid)
returns setof integer
language sql
stable
security definer
set search_path = ''
as $$
  select js.grams
  from public.jar_sizes js
  where js.owner_id = p_owner
    and exists (
      select 1 from public.honey_harvests hh
      where hh.owner_id = p_owner and public.can_jar_honey(hh.owner_id, hh.apiary_id)
    )
  order by js.grams;
$$;

-- Saves one jarring (Story_019). p_sources: [{"harvest_id": uuid, "kg": number}],
-- p_lines: [{"grams": integer, "count": integer}]. Returns the new jarring id.
-- Errors: invalid_jarring (shape), harvest_not_found, not_allowed (42501), jarring_mixed
-- (INV-HONEY-003), over_remaining (INV-HONEY-004), unknown_jar_size, over_weight (OQ-023).
create function public.create_jarring(p_jarring_date date, p_sources jsonb, p_lines jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source_count integer;
  v_owner uuid;
  v_type public.honey_type;
  v_year integer;
  v_jarring uuid;
begin
  if (select auth.uid()) is null or p_jarring_date is null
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

  -- Lock the source harvests (in id order, so two jarrings can't deadlock). A second jarring of the
  -- same harvest waits here and then sees the kg the first one used.
  perform 1 from public.honey_harvests hh
  where hh.id in (select s.harvest_id from jsonb_to_recordset(p_sources) as s (harvest_id uuid))
  order by hh.id
  for update;
  get diagnostics v_source_count = row_count;
  if v_source_count <> jsonb_array_length(p_sources) then
    raise exception 'harvest_not_found';
  end if;

  if exists (
    select 1 from public.honey_harvests hh
    where hh.id in (select s.harvest_id from jsonb_to_recordset(p_sources) as s (harvest_id uuid))
      and not public.can_jar_honey(hh.owner_id, hh.apiary_id)
  ) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  -- INV-HONEY-003: one owner, honey type and harvest year.
  select min(hh.owner_id::text)::uuid, min(hh.honey_type), min(extract(year from hh.harvest_date))::integer
    into v_owner, v_type, v_year
  from public.honey_harvests hh
  where hh.id in (select s.harvest_id from jsonb_to_recordset(p_sources) as s (harvest_id uuid))
  having count(distinct (hh.owner_id, hh.honey_type, extract(year from hh.harvest_date))) = 1;
  if v_owner is null then
    raise exception 'jarring_mixed';
  end if;

  -- INV-HONEY-004: never more than what is left of a harvest.
  if exists (
    select 1
    from jsonb_to_recordset(p_sources) as s (harvest_id uuid, kg numeric)
    join public.honey_harvests hh on hh.id = s.harvest_id
    where s.kg > hh.kg - public.harvest_kg_used(hh.id)
  ) then
    raise exception 'over_remaining';
  end if;

  -- Only the owner's jar sizes.
  if exists (
    select 1 from jsonb_to_recordset(p_lines) as l (grams integer)
    where not exists (select 1 from public.jar_sizes js where js.owner_id = v_owner and js.grams = l.grams)
  ) then
    raise exception 'unknown_jar_size';
  end if;

  -- OQ-023: the jars weigh at most the kg used.
  if (select sum(l.count::numeric * l.grams) from jsonb_to_recordset(p_lines) as l (grams integer, count integer))
     > 1000 * (select sum(s.kg) from jsonb_to_recordset(p_sources) as s (kg numeric)) then
    raise exception 'over_weight';
  end if;

  insert into public.jarrings (owner_id, jarring_date, honey_type, harvest_year, created_by)
  values (v_owner, p_jarring_date, v_type, v_year, (select auth.uid()))
  returning id into v_jarring;

  insert into public.jarring_sources (jarring_id, harvest_id, kg_used)
  select v_jarring, s.harvest_id, s.kg from jsonb_to_recordset(p_sources) as s (harvest_id uuid, kg numeric);

  insert into public.jarring_lines (jarring_id, grams, count)
  select v_jarring, l.grams, l.count from jsonb_to_recordset(p_lines) as l (grams integer, count integer);

  return v_jarring;
end;
$$;

revoke execute on function public.jarrable_harvests() from public, anon;
revoke execute on function public.jar_sizes_of(uuid) from public, anon;
revoke execute on function public.create_jarring(date, jsonb, jsonb) from public, anon;
grant execute on function public.jarrable_harvests() to authenticated;
grant execute on function public.jar_sizes_of(uuid) to authenticated;
grant execute on function public.create_jarring(date, jsonb, jsonb) to authenticated;

-- A harvest in jars keeps its honey type and year, and its kg can't drop below the kg used
-- (Arthur, 2026-12-04). Deleting it is blocked by the jarring_sources foreign key.
create function public.guard_jarred_harvest()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used numeric := public.harvest_kg_used(old.id);
begin
  if v_used = 0 then
    return new;
  end if;
  if new.honey_type <> old.honey_type
     or extract(year from new.harvest_date) <> extract(year from old.harvest_date) then
    raise exception 'harvest_jarred';
  end if;
  if new.kg < v_used then
    raise exception 'harvest_kg_below_used';
  end if;
  return new;
end;
$$;

create trigger honey_harvests_guard_jarred
before update on public.honey_harvests
for each row execute function public.guard_jarred_harvest();

revoke execute on function public.guard_jarred_harvest() from public, anon, authenticated;

-- hive_harvests (018) now also returns kg_used, so the edit screen can apply the rules above.
drop function public.hive_harvests(uuid);

create function public.hive_harvests(target_hive uuid)
returns table (
  id uuid,
  harvest_date date,
  kg numeric,
  honey_type public.honey_type,
  lot_number text,
  author_name text,
  created_at timestamptz,
  can_manage boolean,
  kg_used numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select hh.id, hh.harvest_date, hh.kg, hh.honey_type, hh.lot_number,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as author_name,
         hh.created_at,
         public.can_manage_hive_action(hh.author_id, hh.hive_id) as can_manage,
         public.harvest_kg_used(hh.id) as kg_used
  from public.honey_harvests hh
  join public.hives h on h.id = hh.hive_id
  left join public.profiles p on p.user_id = hh.author_id
  left join auth.users u on u.id = hh.author_id
  where hh.hive_id = target_hive
    and public.is_apiary_member(h.apiary_id)
  order by hh.harvest_date desc, hh.created_at desc;
$$;

revoke execute on function public.hive_harvests(uuid) from public, anon;
grant execute on function public.hive_harvests(uuid) to authenticated;
