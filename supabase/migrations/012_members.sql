-- HiveMind 012: the owner sees the members and changes their roles (Story_005, CAP-004).
-- Run once after 011.

-- Members of an apiary with the name to show (DEC-005: display name, else email), for the owner
-- only (BR-MEMBER-006). security definer because members' emails live in auth.users.
-- Raises not_owner (42501) for anyone else. Owner first, then by name.
create function public.apiary_members_overview(p_apiary uuid)
returns table (user_id uuid, name text, role public.apiary_role, is_me boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.apiary_role_of(p_apiary) is distinct from 'owner' then
    raise exception 'not_owner' using errcode = '42501';
  end if;

  return query
    select m.user_id,
           coalesce(nullif(btrim(p.display_name), ''), u.email, 'Former member') as name,
           m.role,
           m.user_id = (select auth.uid()) as is_me
    from public.apiary_members m
    left join public.profiles p on p.user_id = m.user_id
    left join auth.users u on u.id = m.user_id
    where m.apiary_id = p_apiary
    order by m.role = 'owner' desc, lower(coalesce(nullif(btrim(p.display_name), ''), u.email));
end;
$$;

-- Change a member's role (Story_005). Only the owner (BR-MEMBER-001); the owner's own row is
-- never changed and nobody becomes owner (BR-MEMBER-005).
-- Raises not_owner (42501), invalid_role, owner_role_fixed, member_not_found.
create function public.change_member_role(p_apiary uuid, p_user uuid, p_role public.apiary_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.apiary_role_of(p_apiary) is distinct from 'owner' then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'invalid_role';
  end if;
  if exists (
    select 1 from public.apiary_members
    where apiary_id = p_apiary and user_id = p_user and role = 'owner'
  ) then
    raise exception 'owner_role_fixed';
  end if;

  update public.apiary_members set role = p_role
  where apiary_id = p_apiary and user_id = p_user;
  if not found then
    raise exception 'member_not_found';
  end if;
end;
$$;

revoke execute on function public.apiary_members_overview(uuid) from public, anon;
revoke execute on function public.change_member_role(uuid, uuid, public.apiary_role) from public, anon;
grant execute on function public.apiary_members_overview(uuid) to authenticated;
grant execute on function public.change_member_role(uuid, uuid, public.apiary_role) to authenticated;
