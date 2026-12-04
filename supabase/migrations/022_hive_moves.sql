-- HiveMind 022: move a hive to another apiary, with a location history (Story_016, CAP-005).
-- Run once after 021. Rules:
--   BR-MOVE-001: the mover is contributor+ in the hive's apiary and in the target apiary;
--   BR-MOVE-002: a hive with the same name in the target blocks the move (unique (apiary_id, name)
--     raises 23505; the app says "Rename the hive first");
--   BR-MOVE-003 / OQ-006 / OQ-021: nothing else changes. The log, harvests and reminders only store
--     hive_id, so they follow the hive, and every policy checks the hive's current apiary: members
--     of only the old apiary lose access at once;
--   BR-MOVE-004: honey_harvests keep their own apiary_id/apiary_name, so they still show where
--     the honey was harvested.

-- One row per move. The apiary names are a snapshot: the history stays readable after a rename
-- or after the old apiary is deleted. Only read through hive_locations (no client grants).
create table public.hive_moves (
  id               uuid primary key default gen_random_uuid(),
  hive_id          uuid not null references public.hives (id) on delete cascade,
  from_apiary_name text not null,
  to_apiary_name   text not null,
  moved_by         uuid references auth.users (id) on delete set null,
  moved_at         timestamptz not null default now()
);

create index hive_moves_hive_id_idx on public.hive_moves (hive_id);

alter table public.hive_moves enable row level security;

-- Moves the hive and records the move. Locks the hive row so two moves can't race.
-- Raises not_allowed (42501) when the hive is not visible or the role is missing in either
-- apiary, same_apiary when the target is the current apiary, and 23505 on a name clash.
create function public.move_hive(p_hive uuid, p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  source uuid;
begin
  select apiary_id into source from public.hives where id = p_hive for update;
  -- "is not true": a missing role (not a member, or no such apiary) gives null, which must block too.
  if source is null
     or (public.apiary_role_of(source) in ('owner', 'administrator', 'contributor')) is not true
     or (public.apiary_role_of(p_target) in ('owner', 'administrator', 'contributor')) is not true then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if source = p_target then
    raise exception 'same_apiary';
  end if;

  update public.hives set apiary_id = p_target where id = p_hive;

  insert into public.hive_moves (hive_id, from_apiary_name, to_apiary_name, moved_by)
  select p_hive, f.name, t.name, (select auth.uid())
  from public.apiaries f, public.apiaries t
  where f.id = source and t.id = p_target;
end;
$$;

-- The location history of a hive, newest first, with the mover's display name (email as
-- fallback, DEC-005). Every member of the hive's current apiary may read it.
create function public.hive_locations(target_hive uuid)
returns table (
  id uuid,
  from_apiary_name text,
  to_apiary_name text,
  moved_by_name text,
  moved_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.from_apiary_name, m.to_apiary_name,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as moved_by_name,
         m.moved_at
  from public.hive_moves m
  join public.hives h on h.id = m.hive_id
  left join public.profiles p on p.user_id = m.moved_by
  left join auth.users u on u.id = m.moved_by
  where m.hive_id = target_hive
    and public.is_apiary_member(h.apiary_id)
  order by m.moved_at desc;
$$;

revoke execute on function public.move_hive(uuid, uuid) from public, anon;
revoke execute on function public.hive_locations(uuid) from public, anon;
grant execute on function public.move_hive(uuid, uuid) to authenticated;
grant execute on function public.hive_locations(uuid) to authenticated;

-- AC5 / BR-MOVE-004: hive_harvests (020) also returns harvested_in, the apiary name a harvest was
-- made in, but only when that is not the hive's current apiary (so only after a move).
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
  kg_used numeric,
  harvested_in text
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
         public.harvest_kg_used(hh.id) as kg_used,
         case when hh.apiary_id is distinct from h.apiary_id then hh.apiary_name end as harvested_in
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
