-- HiveMind 010: the owner invites beekeepers to an apiary (Story_003, ADR003). Run once after 009.
-- Accepting and declining follow in Story_004; cancelling in Story_006.

create table public.apiary_invitations (
  id         uuid primary key default gen_random_uuid(),
  apiary_id  uuid not null references public.apiaries (id) on delete cascade,
  -- Stored in lowercase; may belong to nobody yet (BR-MEMBER-004).
  email      text not null check (email = lower(btrim(email)) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  -- INV-MEMBER-002: the owner role is never invited.
  role       public.apiary_role not null check (role <> 'owner'),
  invited_by uuid default auth.uid() references auth.users (id) on delete set null,
  status     text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now()
);

-- INV-MEMBER-001: at most one pending invitation per apiary and email.
create unique index apiary_invitations_one_pending
  on public.apiary_invitations (apiary_id, email) where status = 'pending';

alter table public.apiary_invitations enable row level security;

-- The owner sees the invitations of their apiaries (the invitee's view comes with Story_004).
create policy "owners can read their apiary invitations" on public.apiary_invitations
  for select to authenticated
  using (public.apiary_role_of(apiary_id) = 'owner');

grant select on public.apiary_invitations to authenticated;

-- Invite a beekeeper by email (Story_003). Inserting only goes through this function, because
-- "already a member" (BR-MEMBER-003) needs the members' emails, which the app cannot read.
-- Raises: not_owner (BR-MEMBER-001), already_member (BR-MEMBER-003),
--         already_invited (INV-MEMBER-001), invalid_email, invalid_role.
create function public.invite_beekeeper(p_apiary uuid, p_email text, p_role public.apiary_role)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized text := lower(btrim(p_email));
  new_id uuid;
begin
  if public.apiary_role_of(p_apiary) is distinct from 'owner' then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'invalid_role';
  end if;
  if normalized !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'invalid_email';
  end if;
  if exists (
    select 1 from public.apiary_members m
    join auth.users u on u.id = m.user_id
    where m.apiary_id = p_apiary and lower(u.email) = normalized
  ) then
    raise exception 'already_member';
  end if;
  if exists (
    select 1 from public.apiary_invitations i
    where i.apiary_id = p_apiary and i.email = normalized and i.status = 'pending'
  ) then
    raise exception 'already_invited';
  end if;

  insert into public.apiary_invitations (apiary_id, email, role, invited_by)
  values (p_apiary, normalized, p_role, (select auth.uid()))
  returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function public.invite_beekeeper(uuid, text, public.apiary_role) from public, anon;
grant execute on function public.invite_beekeeper(uuid, text, public.apiary_role) to authenticated;
