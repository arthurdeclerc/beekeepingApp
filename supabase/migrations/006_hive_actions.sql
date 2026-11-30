-- HiveMind 006: action log per hive, starting with notes (Story_008, ADR004). Run once after 005.
-- Later stories add more action types with `alter type public.hive_action_type add value ...`.

create type public.hive_action_type as enum ('note');

create table public.hive_actions (
  id          uuid primary key default gen_random_uuid(),
  hive_id     uuid not null references public.hives (id) on delete cascade,
  type        public.hive_action_type not null,
  action_date date not null default current_date,
  note        text not null default '' check (char_length(note) <= 2000),
  -- Type-specific fields (ADR004); a note has none.
  details     jsonb not null default '{}'::jsonb,
  -- BR-LOG-001: always the signed-in user (default + insert policy). Kept when the account is deleted.
  author_id   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  -- A note needs text.
  check (type <> 'note' or char_length(btrim(note)) > 0)
);

create index hive_actions_hive_id_idx on public.hive_actions (hive_id, action_date desc, created_at desc);

alter table public.hive_actions enable row level security;

-- AC4: only members of the hive's apiary can read its log.
create policy "members can read hive actions" on public.hive_actions
  for select to authenticated
  using (exists (
    select 1 from public.hives h
    where h.id = hive_id and public.is_apiary_member(h.apiary_id)
  ));

-- BR-LOG-004: owner, administrators and contributors may log; read-only members may not.
create policy "contributors can log hive actions" on public.hive_actions
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.hives h
      where h.id = hive_id
        and public.apiary_role_of(h.apiary_id) in ('owner', 'administrator', 'contributor')
    )
  );

grant select on public.hive_actions to authenticated;
grant insert (hive_id, type, action_date, note, details) on public.hive_actions to authenticated;

-- The log of one hive, newest first, with the author's display name (DEC-005: email when the
-- author has no name). security definer because members cannot read each other's email;
-- the membership check below keeps AC4.
create function public.hive_log(target_hive uuid)
returns table (
  id uuid,
  type public.hive_action_type,
  action_date date,
  note text,
  details jsonb,
  author_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.type, a.action_date, a.note, a.details,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as author_name,
         a.created_at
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
