-- HiveMind 021: the honey inventory (Story_020, CAP-014, ADR005). Run once after 020.
-- Rules:
--   BR-STOCK-002 / OQ-013: the owner sees all of their jarrings; a contributor+ member sees the
--     jarrings with at least one harvest from an apiary where they are contributor+; read-only
--     members see nothing;
--   OQ-024: a jarring that mixes apiaries is shown whole under every apiary it took honey from
--     (the app labels it "mixed"; no split totals);
--   BR-STOCK-003: a harvest whose apiary or hive was deleted keeps the names; the flags below let
--     the app label them "deleted".
-- The stock is not stored: the app adds up the jar lines of the jarrings it gets (ADR005).
-- Removals (Story_022) will be subtracted once they exist.

-- One row per jarring the caller may see, newest first, with its jar lines and its sources
-- (lot, hive, apiary, kg used) as JSON arrays. security definer: the tables only let the owner read.
create function public.honey_inventory()
returns table (
  id uuid,
  owner_id uuid,
  owner_name text,
  jarring_date date,
  honey_type public.honey_type,
  harvest_year integer,
  lines jsonb,
  sources jsonb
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
          where s.jarring_id = j.id) as sources
  from public.jarrings j
  left join public.profiles p on p.user_id = j.owner_id
  left join auth.users u on u.id = j.owner_id
  where j.owner_id = (select auth.uid())
     or exists (
       select 1
       from public.jarring_sources s
       join public.honey_harvests hh on hh.id = s.harvest_id
       where s.jarring_id = j.id
         and public.apiary_role_of(hh.apiary_id) in ('owner', 'administrator', 'contributor')
     )
  order by j.jarring_date desc, j.created_at desc;
$$;

revoke execute on function public.honey_inventory() from public, anon;
grant execute on function public.honey_inventory() to authenticated;
