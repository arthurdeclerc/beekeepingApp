-- HiveMind 011: the invitee accepts or declines an invitation (Story_004, CAP-003, ADR003).
-- Run once after 010. Invitations are matched on the email of the signed-in account, so an
-- invitation made before the account existed shows up at the first login (BR-MEMBER-004).

alter table public.apiary_invitations add column responded_at timestamptz;

-- The signed-in user's pending invitations, newest first, with what the invitee needs to decide:
-- apiary name, role and who invited (display name or email, DEC-005). security definer because
-- the invitee cannot read the apiary or the inviter yet.
create function public.my_invitations()
returns table (
  id uuid,
  apiary_id uuid,
  apiary_name text,
  role public.apiary_role,
  invited_by_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.apiary_id, a.name, i.role,
         coalesce(nullif(btrim(p.display_name), ''), u.email) as invited_by_name,
         i.created_at
  from public.apiary_invitations i
  join public.apiaries a on a.id = i.apiary_id
  left join public.profiles p on p.user_id = i.invited_by
  left join auth.users u on u.id = i.invited_by
  where i.status = 'pending'
    and i.email = lower((select auth.jwt()) ->> 'email')
  order by i.created_at desc;
$$;

-- Accept: the caller becomes a member with the invited role; the invitation is marked accepted.
-- Only a pending invitation for the caller's own email (AC5); anything else is "not found",
-- so nothing leaks about other people's invitations. Returns the apiary id.
create function public.accept_invitation(p_invitation uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.apiary_invitations%rowtype;
begin
  select * into target from public.apiary_invitations
  where id = p_invitation
    and status = 'pending'
    and email = lower((select auth.jwt()) ->> 'email')
  for update;
  if not found then
    raise exception 'invitation_not_found';
  end if;

  insert into public.apiary_members (apiary_id, user_id, role)
  values (target.apiary_id, (select auth.uid()), target.role)
  on conflict (apiary_id, user_id) do nothing;

  update public.apiary_invitations
  set status = 'accepted', responded_at = now()
  where id = target.id;

  return target.apiary_id;
end;
$$;

-- Decline: no access; the owner sees the invitation as declined (AC3).
create function public.decline_invitation(p_invitation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.apiary_invitations
  set status = 'declined', responded_at = now()
  where id = p_invitation
    and status = 'pending'
    and email = lower((select auth.jwt()) ->> 'email');
  if not found then
    raise exception 'invitation_not_found';
  end if;
end;
$$;

revoke execute on function public.my_invitations() from public, anon;
revoke execute on function public.accept_invitation(uuid) from public, anon;
revoke execute on function public.decline_invitation(uuid) from public, anon;
grant execute on function public.my_invitations() to authenticated;
grant execute on function public.accept_invitation(uuid) to authenticated;
grant execute on function public.decline_invitation(uuid) to authenticated;
