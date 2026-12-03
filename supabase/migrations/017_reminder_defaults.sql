-- HiveMind 017: each user's own follow-up days per action type (Story_015, CAP-009b). Run once after 016.
-- Rules:
--   only varroa_treatment, feeding and inspection have a follow-up (BR-LOG-005);
--   days is a whole number 1-365 (BR-REMIND-003, OQ-022);
--   a user only reads and writes their own rows (AC3); no row means the app's default 14/7/9.

create table public.reminder_defaults (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  action_type public.hive_action_type not null
              check (action_type in ('varroa_treatment', 'feeding', 'inspection')),
  days        integer not null check (days between 1 and 365),
  primary key (user_id, action_type)
);

alter table public.reminder_defaults enable row level security;

create policy "users read their own reminder defaults" on public.reminder_defaults
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "users add their own reminder defaults" on public.reminder_defaults
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "users change their own reminder defaults" on public.reminder_defaults
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- The app saves with an upsert on (user_id, action_type); user_id always comes from the default.
-- An upsert also sets action_type in its update part, hence the update grant on it.
grant select on public.reminder_defaults to authenticated;
grant insert (action_type, days) on public.reminder_defaults to authenticated;
grant update (action_type, days) on public.reminder_defaults to authenticated;
