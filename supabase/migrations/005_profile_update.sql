-- HiveMind 005: users change their own display name (Story_002, DEC-005). Run once after 004.

-- Only your own row, and never back to empty: the name is required when saving.
-- (Existing rows may still be '' until their owner sets a name; the app then shows the email.)
create policy "users can set their own display name" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and btrim(display_name) <> '');

grant update (display_name) on public.profiles to authenticated;
