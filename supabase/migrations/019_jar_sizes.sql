-- HiveMind 019: each owner's own list of jar sizes (Story_018, CAP-013, ENT-006). Run once after 018.
-- Rules:
--   a size is a whole number of grams above 0, once per owner (no duplicates);
--   every user starts with 250/450/500/1000 g (OQ-012c), seeded at sign-up and backfilled below;
--   a user only reads, adds and removes their own sizes;
--   OQ-018: removing a size only hides it for new jarrings. Jarring lines (Story_019) store the
--   grams themselves (ADR005), so existing stock of a removed size stays visible.

create table public.jar_sizes (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  grams    integer not null check (grams > 0),
  primary key (owner_id, grams)
);

alter table public.jar_sizes enable row level security;

create policy "users read their own jar sizes" on public.jar_sizes
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "users add their own jar sizes" on public.jar_sizes
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "users remove their own jar sizes" on public.jar_sizes
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- owner_id always comes from the default; there is nothing to update (remove and add instead).
grant select, delete on public.jar_sizes to authenticated;
grant insert (grams) on public.jar_sizes to authenticated;

-- New users get the default sizes. Runs as the auth admin at sign-up, hence security definer.
create function public.seed_default_jar_sizes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.jar_sizes (owner_id, grams)
  select new.id, grams from unnest(array[250, 450, 500, 1000]) as grams;
  return new;
end;
$$;

create trigger users_seed_jar_sizes
after insert on auth.users
for each row execute function public.seed_default_jar_sizes();

revoke execute on function public.seed_default_jar_sizes() from public, anon, authenticated;

-- Existing accounts get the defaults too.
insert into public.jar_sizes (owner_id, grams)
select users.id, grams
from auth.users as users
cross join unnest(array[250, 450, 500, 1000]) as grams
on conflict do nothing;
