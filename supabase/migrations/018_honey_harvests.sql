-- HiveMind 018: honey harvests per hive with a lot number (Story_017, ADR004, CAP-010). Run once after 017.
-- Rules (agreed 2026-12-03):
--   kg: 0 < kg <= 100, 2 decimals (INV-HONEY-002);
--   honey type from a fixed list (DEC-004);
--   lot number YYYY-NN with YYYY = harvest year, unique per owner, generated in sequence per owner
--   per year (01, 02, ... 99, 100, ...) and editable (INV-HONEY-001);
--   the owner is the apiary's owner at harvest time; hive and apiary names are kept as a snapshot,
--   so a harvest survives deleting its apiary (OQ-015, BR-STOCK-003);
--   contributor+ add; edit and delete follow the log rules (can_manage_hive_action, Story_010).
-- Not a hive_action (ADR004): its own table, never part of a batch (BR-BATCH-002).

create type public.honey_type as enum ('spring', 'summer', 'heather', 'forest', 'other');

create table public.honey_harvests (
  id           uuid primary key default gen_random_uuid(),
  hive_id      uuid references public.hives (id) on delete set null,
  hive_name    text not null,
  apiary_id    uuid references public.apiaries (id) on delete set null,
  apiary_name  text not null,
  owner_id     uuid not null references auth.users (id) on delete cascade,
  author_id    uuid default auth.uid() references auth.users (id) on delete set null,
  harvest_date date not null default current_date,
  kg           numeric(5, 2) not null check (kg > 0 and kg <= 100),
  honey_type   public.honey_type not null,
  lot_number   text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (owner_id, lot_number),
  check (
    lot_number ~ '^[0-9]{4}-[0-9]{2,}$'
    and split_part(lot_number, '-', 1) = extract(year from harvest_date)::int::text
  )
);

create index honey_harvests_hive_id_idx on public.honey_harvests (hive_id);
create index honey_harvests_apiary_id_idx on public.honey_harvests (apiary_id);
create index honey_harvests_author_id_idx on public.honey_harvests (author_id);

-- Fills in what the app never sends: owner, snapshots, author and (on insert) the next lot number.
-- security definer: the next lot number must see all of the owner's harvests, also those in
-- apiaries the caller is not a member of. Rights are still checked by RLS after this trigger.
create function public.prepare_honey_harvest()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year text := extract(year from new.harvest_date)::int::text;
  v_next integer;
begin
  select h.name, a.id, a.name, a.owner_id
    into new.hive_name, new.apiary_id, new.apiary_name, new.owner_id
  from public.hives h
  join public.apiaries a on a.id = h.apiary_id
  where h.id = new.hive_id;
  if not found then
    raise exception 'hive_not_found';
  end if;
  new.author_id := (select auth.uid());

  -- One lot number at a time per owner, so two harvests saved together never get the same one.
  perform pg_advisory_xact_lock(hashtextextended('honey_lot:' || new.owner_id::text, 0));
  select coalesce(max(split_part(lot_number, '-', 2)::integer), 0) + 1
    into v_next
  from public.honey_harvests
  where owner_id = new.owner_id and split_part(lot_number, '-', 1) = v_year;
  -- Not lpad: it would cut 100 down to "10".
  new.lot_number := v_year || '-' || case when v_next < 10 then '0' || v_next::text else v_next::text end;
  return new;
end;
$$;

create trigger honey_harvests_prepare
before insert on public.honey_harvests
for each row execute function public.prepare_honey_harvest();

create trigger honey_harvests_touch_updated_at
before update on public.honey_harvests
for each row execute function public.touch_updated_at();

revoke execute on function public.prepare_honey_harvest() from public, anon, authenticated;

alter table public.honey_harvests enable row level security;

-- The owner always sees their harvests (also after the apiary is deleted); members of the hive's
-- current apiary see them in the hive log, like any other log entry (DEC-003).
create policy "owners and hive members can read honey harvests" on public.honey_harvests
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (select 1 from public.hives h where h.id = hive_id and public.is_apiary_member(h.apiary_id))
  );

create policy "contributors can add honey harvests" on public.honey_harvests
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.hives h
      where h.id = hive_id
        and public.apiary_role_of(h.apiary_id) in ('owner', 'administrator', 'contributor')
    )
  );

create policy "authors and admins can edit honey harvests" on public.honey_harvests
  for update to authenticated
  using (public.can_manage_hive_action(author_id, hive_id))
  with check (public.can_manage_hive_action(author_id, hive_id));

create policy "authors and admins can delete honey harvests" on public.honey_harvests
  for delete to authenticated
  using (public.can_manage_hive_action(author_id, hive_id));

grant select on public.honey_harvests to authenticated;
grant insert (hive_id, harvest_date, kg, honey_type) on public.honey_harvests to authenticated;
grant update (harvest_date, kg, honey_type, lot_number) on public.honey_harvests to authenticated;
grant delete on public.honey_harvests to authenticated;

-- The harvests of one hive for its log, with the author's display name (DEC-005) and whether the
-- caller may change them. security definer for the author's email; the membership check keeps
-- the read rule.
create function public.hive_harvests(target_hive uuid)
returns table (
  id uuid,
  harvest_date date,
  kg numeric,
  honey_type public.honey_type,
  lot_number text,
  author_name text,
  created_at timestamptz,
  can_manage boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select hh.id, hh.harvest_date, hh.kg, hh.honey_type, hh.lot_number,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as author_name,
         hh.created_at,
         public.can_manage_hive_action(hh.author_id, hh.hive_id) as can_manage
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
