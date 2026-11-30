-- HiveMind 008: edit and delete log entries (Story_010, BR-LOG-002/003). Run once after 007.
-- Who may change an entry:
--   owner and administrators: every entry of their apiary (BR-LOG-003);
--   contributors: only their own entries (BR-LOG-002);
--   read-only members: nothing, also not their own older entries (BR-LOG-004, decided 2026-11-30).
-- The type, hive and author never change: only date, note and details can be updated.

alter table public.hive_actions add column updated_at timestamptz not null default now();

-- Keeps updated_at current on every edit.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger hive_actions_touch_updated_at
before update on public.hive_actions
for each row execute function public.touch_updated_at();

revoke execute on function public.touch_updated_at() from public, anon, authenticated;

-- True when the signed-in user may edit or delete an entry with this author on this hive.
create function public.can_manage_hive_action(entry_author uuid, entry_hive uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select public.apiary_role_of(h.apiary_id) in ('owner', 'administrator')
        or (entry_author = (select auth.uid()) and public.apiary_role_of(h.apiary_id) = 'contributor')
    from public.hives h
    where h.id = entry_hive
  ), false);
$$;

revoke execute on function public.can_manage_hive_action(uuid, uuid) from public, anon;
grant execute on function public.can_manage_hive_action(uuid, uuid) to authenticated;

create policy "authors and admins can edit hive actions" on public.hive_actions
  for update to authenticated
  using (public.can_manage_hive_action(author_id, hive_id))
  with check (public.can_manage_hive_action(author_id, hive_id));

create policy "authors and admins can delete hive actions" on public.hive_actions
  for delete to authenticated
  using (public.can_manage_hive_action(author_id, hive_id));

grant update (action_date, note, details) on public.hive_actions to authenticated;
grant delete on public.hive_actions to authenticated;

-- hive_log now also tells the app which entries the user may change (to show the buttons).
drop function public.hive_log(uuid);

create function public.hive_log(target_hive uuid)
returns table (
  id uuid,
  type public.hive_action_type,
  action_date date,
  note text,
  details jsonb,
  author_name text,
  created_at timestamptz,
  can_manage boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.type, a.action_date, a.note, a.details,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as author_name,
         a.created_at,
         public.can_manage_hive_action(a.author_id, a.hive_id) as can_manage
  from public.hive_actions a
  join public.hives h on h.id = a.hive_id
  left join public.profiles p on p.user_id = a.author_id
  left join auth.users u on u.id = a.author_id
  where a.hive_id = target_hive
    and public.is_apiary_member(h.apiary_id)
  order by a.action_date desc, a.created_at desc;
$$;

revoke execute on function public.hive_log(uuid) from public, anon;
grant execute on function public.hive_log(uuid) to authenticated;
