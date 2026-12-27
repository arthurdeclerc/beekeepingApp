-- Story_038 (CR-006, INV-HONEY-001): one odd lot number never blocks new harvests.
-- Before, '2026-99999999999' was accepted; the automatic numbering then failed on it (integer out of
-- range), so nobody could record a harvest for that owner and year any more.

-- The part after the year: 2 to 5 digits, which is what fits in the app's field (YYYY-NNNNN).
alter table public.honey_harvests drop constraint honey_harvests_check;
alter table public.honey_harvests add constraint honey_harvests_check check (
  lot_number ~ '^[0-9]{4}-[0-9]{2,5}$'
  and split_part(lot_number, '-', 1) = extract(year from harvest_date)::int::text
);

-- As in migration 018, plus: when 99999 is taken, use the lowest free number of that year instead of
-- a 6-digit one. Normal numbering (highest + 1) is unchanged.
create or replace function public.prepare_honey_harvest()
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

  if v_next > 99999 then
    select min(free.n) into v_next
    from (
      select generate_series(1, 99999) as n
      except
      select split_part(lot_number, '-', 2)::integer
      from public.honey_harvests
      where owner_id = new.owner_id and split_part(lot_number, '-', 1) = v_year
    ) as free;
  end if;

  -- Not lpad: it would cut 100 down to "10".
  new.lot_number := v_year || '-' || case when v_next < 10 then '0' || v_next::text else v_next::text end;
  return new;
end;
$$;
