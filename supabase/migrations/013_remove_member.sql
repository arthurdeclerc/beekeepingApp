-- HiveMind 013: the owner removes a member or cancels an invitation (Story_006, CAP-004).
-- Run once after 012. A removed member loses all access at once, because every policy checks
-- apiary_members. Their log entries stay, with their name as author.

-- Remove a member. Owner only; never the owner row (BR-MEMBER-005).
-- Raises not_owner (42501), owner_cannot_be_removed, member_not_found.
create function public.remove_member(p_apiary uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.apiary_role_of(p_apiary) is distinct from 'owner' then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.apiary_members
    where apiary_id = p_apiary and user_id = p_user and role = 'owner'
  ) then
    raise exception 'owner_cannot_be_removed';
  end if;

  delete from public.apiary_members where apiary_id = p_apiary and user_id = p_user;
  if not found then
    raise exception 'member_not_found';
  end if;
end;
$$;

-- Cancel a pending invitation. Owner only. A cancelled invitation can no longer be accepted,
-- because accept_invitation only takes pending ones (AC2). Raises not_owner, invitation_not_found.
create function public.cancel_invitation(p_invitation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_apiary uuid := (select apiary_id from public.apiary_invitations where id = p_invitation);
begin
  if target_apiary is null or public.apiary_role_of(target_apiary) is distinct from 'owner' then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  update public.apiary_invitations
  set status = 'cancelled', responded_at = now()
  where id = p_invitation and status = 'pending';
  if not found then
    raise exception 'invitation_not_found';
  end if;
end;
$$;

revoke execute on function public.remove_member(uuid, uuid) from public, anon;
revoke execute on function public.cancel_invitation(uuid) from public, anon;
grant execute on function public.remove_member(uuid, uuid) to authenticated;
grant execute on function public.cancel_invitation(uuid) to authenticated;
