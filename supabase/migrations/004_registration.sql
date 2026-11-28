-- HiveMind 004: self-registration with a registration code + display names (Story_001, ADR002, DEC-005).
-- Run once after 003. Afterwards, in the Supabase dashboard:
--   1. Authentication > Hooks > "Before User Created" > Postgres > public.hook_check_registration_code
--   2. Authentication > Sign In / Providers > Email: turn OFF "Confirm email" (no email delivery, risk R2 accepted)
--   3. Authentication > Sign In / Providers > Email: minimum password length 8 (OQ-020)
--   4. Set the code (only you know it; never commit it):
--      insert into private.registration_code (code) values ('<your code>')
--      on conflict (id) do update set code = excluded.code;
-- Until a code is set, every sign-up is rejected.

-- 1. The secret code -------------------------------------------------------
-- The "private" schema is not exposed through the API, so the app can never read the code.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Single-row table: id is always true, so there is at most one code.
create table private.registration_code (
  id   boolean primary key default true check (id),
  code text not null check (char_length(code) >= 6)
);

-- 2. Profiles ----------------------------------------------------------------
-- Display name shown as author (DEC-005). Empty for accounts that existed before sign-up;
-- the app then shows the email instead.
create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default ''
               check (display_name = '' or char_length(btrim(display_name)) between 1 and 50),
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "users can read their own profile" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.profiles to authenticated;

-- Existing accounts get an empty profile (email fallback in the app).
insert into public.profiles (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- 3. Sign-up hook (Story_001, BR-ACCOUNT-001) --------------------------------------
-- Called by Supabase Auth before a user is created. Rejects the sign-up unless the
-- registration_code in the sign-up metadata matches private.registration_code, and
-- unless a display name of 1-50 characters is given (DEC-005).
-- Returns {} to allow, or {"error": {...}} to block; the message reaches the app.
create function public.hook_check_registration_code(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  given_code text := event -> 'user' -> 'user_metadata' ->> 'registration_code';
  given_name text := btrim(coalesce(event -> 'user' -> 'user_metadata' ->> 'name', ''));
begin
  if given_code is null
     or not exists (select 1 from private.registration_code where code = given_code) then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403, 'message', 'invalid_registration_code'));
  end if;

  if char_length(given_name) not between 1 and 50 then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 400, 'message', 'invalid_display_name'));
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema private to supabase_auth_admin;
grant select on private.registration_code to supabase_auth_admin;
grant execute on function public.hook_check_registration_code(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_check_registration_code(jsonb) from public, anon, authenticated;

-- 4. After sign-up -------------------------------------------------------------
-- Remove the typed code from the stored user metadata, so it is not kept per user (ADR002).
-- Also on update: Supabase Auth writes the sign-up metadata again right after the insert.
create function public.strip_registration_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - 'registration_code';
  return new;
end;
$$;

create trigger users_strip_registration_code
before insert or update of raw_user_meta_data on auth.users
for each row execute function public.strip_registration_code();

-- Create the profile with the display name given at sign-up (DEC-005).
create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, btrim(coalesce(new.raw_user_meta_data ->> 'name', '')));
  return new;
end;
$$;

create trigger users_create_profile
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

revoke execute on function public.strip_registration_code() from public, anon, authenticated;
revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;
