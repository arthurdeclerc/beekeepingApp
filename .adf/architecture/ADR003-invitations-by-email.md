# ADR003: Invitations are matched on the email in the user's login token

- Status: Accepted
- Analysis refs: CAP-002, CAP-003, CAP-004, BR-MEMBER-001..006, INV-MEMBER-001..002

## Decision
- **Storage:** table `apiary_invitations` (apiary, lowercased email, role, invited_by, status, created_at).
  - A unique partial index on `(apiary_id, email) where status = 'pending'` enforces INV-MEMBER-001.
  - The role check excludes `owner` (INV-MEMBER-002).
- **Who sees which invitation (RLS):**
  - The owner sees the invitations of their apiaries.
  - An invitee sees the rows where `email = lower(auth.jwt() ->> 'email')`. This also covers invitations made before the account existed (BR-MEMBER-004).
- **RPCs:**
  - `accept_invitation(id)` and `decline_invitation(id)`.
  - Owner actions: `change_member_role`, `remove_member`, `cancel_invitation`. Member action: `leave_apiary`.
  - Each RPC enforces BR-MEMBER-005: the owner row is never changed.
- **Member list:** a security-definer function returns members with their email, because the app cannot read `auth.users`.

## Alternatives
- Invite links or codes: the user rejected these (OQ-001).
- Email delivery: out of scope.

## Consequences
- This relies on the email in the token being the account email.
- With email confirmation off (ADR002), anyone with the registration code could register with someone else's address and see that person's pending invitations. This is accepted because registration requires the secret code (risk R2).
