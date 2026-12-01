-- HiveMind 014: a member leaves an apiary (Story_007, CAP-004). Run once after 013.
-- The caller removes only their own membership; access ends at once (every policy checks
-- apiary_members). Their log entries stay, with their name as author.
-- Raises owner_cannot_leave (BR-MEMBER-005) and not_a_member.
create function public.leave_apiary(p_apiary uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  my_role public.apiary_role := public.apiary_role_of(p_apiary);
begin
  if my_role is null then
    raise exception 'not_a_member';
  end if;
  if my_role = 'owner' then
    raise exception 'owner_cannot_leave';
  end if;

  delete from public.apiary_members
  where apiary_id = p_apiary and user_id = (select auth.uid());
end;
$$;

revoke execute on function public.leave_apiary(uuid) from public, anon;
grant execute on function public.leave_apiary(uuid) to authenticated;
