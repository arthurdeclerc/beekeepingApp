-- HiveMind 016: mark a reminder as done, or delete it (Story_013, CAP-009, BR-REMIND-002).
-- Run once after 015.
-- Rules: owner, administrators and contributors complete and delete any reminder of their apiary;
-- read-only members only read. A done reminder stays visible with who finished it and when.

alter table public.reminders
  add column done_by uuid references auth.users (id) on delete set null,
  add column done_at timestamptz;

-- The apiary a reminder belongs to: its own, or the one its hive is in now.
create function public.reminder_apiary(p_hive uuid, p_apiary uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_apiary, (select h.apiary_id from public.hives h where h.id = p_hive));
$$;

revoke execute on function public.reminder_apiary(uuid, uuid) from public, anon;
grant execute on function public.reminder_apiary(uuid, uuid) to authenticated;

-- AC2/AC3: contributor+ delete; read-only members cannot.
create policy "contributors can delete reminders" on public.reminders
  for delete to authenticated
  using (public.apiary_role_of(public.reminder_apiary(hive_id, apiary_id)) in ('owner', 'administrator', 'contributor'));

grant delete on public.reminders to authenticated;

-- AC1: mark done; the server records who (the caller) and when. Contributor+ only (AC3).
-- Raises not_allowed (42501) for read-only members and outsiders, reminder_not_found when it
-- does not exist or is already done.
create function public.complete_reminder(p_reminder uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_apiary uuid := (
    select public.reminder_apiary(r.hive_id, r.apiary_id) from public.reminders r where r.id = p_reminder
  );
begin
  if target_apiary is null
     or public.apiary_role_of(target_apiary) not in ('owner', 'administrator', 'contributor')
     or public.apiary_role_of(target_apiary) is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  update public.reminders
  set done_by = (select auth.uid()), done_at = now()
  where id = p_reminder and done_at is null;
  if not found then
    raise exception 'reminder_not_found';
  end if;
end;
$$;

revoke execute on function public.complete_reminder(uuid) from public, anon;
grant execute on function public.complete_reminder(uuid) to authenticated;

-- The list now also says who finished a reminder and when (null while open).
drop function public.apiary_reminders(uuid);

create function public.apiary_reminders(target_apiary uuid)
returns table (
  id uuid,
  hive_id uuid,
  hive_name text,
  title text,
  due_date date,
  created_by_name text,
  created_at timestamptz,
  done_by_name text,
  done_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.hive_id, h.name as hive_name, r.title, r.due_date,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as created_by_name,
         r.created_at,
         case when r.done_at is null then null
              else coalesce(nullif(btrim(dp.display_name), ''), du.email, 'Former member') end as done_by_name,
         r.done_at
  from public.reminders r
  left join public.hives h on h.id = r.hive_id
  left join public.profiles p on p.user_id = r.created_by
  left join auth.users u on u.id = r.created_by
  left join public.profiles dp on dp.user_id = r.done_by
  left join auth.users du on du.id = r.done_by
  where (r.apiary_id = target_apiary or h.apiary_id = target_apiary)
    and public.is_apiary_member(target_apiary);
$$;

revoke execute on function public.apiary_reminders(uuid) from public, anon;
grant execute on function public.apiary_reminders(uuid) to authenticated;
