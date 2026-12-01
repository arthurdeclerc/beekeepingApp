-- HiveMind 015: reminders on a hive or a whole apiary (Story_012, ADR006). Run once after 014.
-- Rules:
--   exactly one target: a hive or an apiary (BR-REMIND-002);
--   every member of the apiary reads them; owner, administrators and contributors create them;
--   title 1-100 characters, any valid due date (also in the past: then it is overdue at once).
-- A hive reminder only stores hive_id, so it follows the hive to another apiary (OQ-021).
-- Done/delete (Story_013) and the link to the source action (Story_014) come in later migrations.

create table public.reminders (
  id          uuid primary key default gen_random_uuid(),
  hive_id     uuid references public.hives (id) on delete cascade,
  apiary_id   uuid references public.apiaries (id) on delete cascade,
  title       text not null check (char_length(title) <= 100 and char_length(btrim(title)) > 0),
  due_date    date not null,
  -- Always the signed-in user (default + insert policy). Kept when the account is deleted.
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (num_nonnulls(hive_id, apiary_id) = 1)
);

create index reminders_hive_id_idx on public.reminders (hive_id);
create index reminders_apiary_id_idx on public.reminders (apiary_id);
create index reminders_created_by_idx on public.reminders (created_by);

alter table public.reminders enable row level security;

-- All members of the target's apiary can read (AC3: also read-only members).
create policy "members can read reminders" on public.reminders
  for select to authenticated
  using (
    public.is_apiary_member(apiary_id)
    or exists (select 1 from public.hives h where h.id = hive_id and public.is_apiary_member(h.apiary_id))
  );

-- Contributor+ create (AC3: read-only members cannot), always as themselves.
create policy "contributors can create reminders" on public.reminders
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and public.apiary_role_of(coalesce(apiary_id, (select h.apiary_id from public.hives h where h.id = hive_id)))
        in ('owner', 'administrator', 'contributor')
  );

grant select on public.reminders to authenticated;
grant insert (hive_id, apiary_id, title, due_date) on public.reminders to authenticated;

-- All reminders of one apiary: its own and those of the hives it has now, with the hive name and
-- the creator's display name (DEC-005: email when there is no name). security definer because
-- members cannot read each other's email; the membership check keeps the read rule.
-- The app sorts them (overdue first, then upcoming).
create function public.apiary_reminders(target_apiary uuid)
returns table (
  id uuid,
  hive_id uuid,
  hive_name text,
  title text,
  due_date date,
  created_by_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.hive_id, h.name as hive_name, r.title, r.due_date,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as created_by_name,
         r.created_at
  from public.reminders r
  left join public.hives h on h.id = r.hive_id
  left join public.profiles p on p.user_id = r.created_by
  left join auth.users u on u.id = r.created_by
  where (r.apiary_id = target_apiary or h.apiary_id = target_apiary)
    and public.is_apiary_member(target_apiary);
$$;

revoke execute on function public.apiary_reminders(uuid) from public, anon;
grant execute on function public.apiary_reminders(uuid) to authenticated;
