import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import type { InvitableRole, Invitation, InvitationStatus, MyInvitation } from '../types/Invitation';

const INVITATION_COLUMNS = 'id, apiary_id, email, role, status, created_at';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isInvitableRole(value: unknown): value is InvitableRole {
  return value === 'administrator' || value === 'contributor' || value === 'read_only';
}

function isStatus(value: unknown): value is InvitationStatus {
  return value === 'pending' || value === 'accepted' || value === 'declined' || value === 'cancelled';
}

/**
 * Checks one `apiary_invitations` row and turns it into an Invitation (Story_003).
 * Throws ServiceError('unknown') when the row does not have the expected shape.
 */
export function parseInvitation(row: unknown): Invitation {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const { id, apiary_id: apiaryId, email, role, status, created_at: createdAt } = row;
  if (
    typeof id !== 'string' ||
    typeof apiaryId !== 'string' ||
    typeof email !== 'string' ||
    !isInvitableRole(role) ||
    !isStatus(status) ||
    typeof createdAt !== 'string'
  ) {
    throw new ServiceError('unknown');
  }
  return { id, apiaryId, email, role, status, createdAt };
}

/**
 * The open and declined invitations of one apiary, newest first (Story_003, Story_004 AC3).
 * RLS only returns them to the apiary's owner; other members get an empty list. Accepted
 * invitations are left out: those people are members now.
 */
export async function getOwnerInvitations(apiaryId: string): Promise<Invitation[]> {
  const { data, error } = await supabase
    .from('apiary_invitations')
    .select(INVITATION_COLUMNS)
    .eq('apiary_id', apiaryId)
    .in('status', ['pending', 'declined'])
    .order('created_at', { ascending: false });
  if (error !== null) throw toServiceError(error);
  return data.map(parseInvitation);
}

/**
 * Invites a beekeeper by email to an apiary with a role (Story_003, CAP-002). The server
 * function lowercases the email and enforces: owner only (forbidden), not already a member
 * (already_member), one pending invitation per email (already_invited), no owner role.
 * The email may belong to nobody yet (BR-MEMBER-004).
 */
export async function inviteBeekeeper(apiaryId: string, email: string, role: InvitableRole): Promise<void> {
  const { error } = await supabase.rpc('invite_beekeeper', {
    p_apiary: apiaryId,
    p_email: email.trim(),
    p_role: role,
  });
  if (error !== null) throw toServiceError(error);
}

/**
 * Checks one row of `my_invitations()` (Story_004). Throws ServiceError('unknown') when the
 * row does not have the expected shape; an inviter without name or email shows as "Former member".
 */
export function parseMyInvitation(row: unknown): MyInvitation {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const {
    id,
    apiary_id: apiaryId,
    apiary_name: apiaryName,
    role,
    invited_by_name: invitedByName,
    created_at: createdAt,
  } = row;
  if (
    typeof id !== 'string' ||
    typeof apiaryId !== 'string' ||
    typeof apiaryName !== 'string' ||
    !isInvitableRole(role) ||
    (invitedByName !== null && typeof invitedByName !== 'string') ||
    typeof createdAt !== 'string'
  ) {
    throw new ServiceError('unknown');
  }
  return { id, apiaryId, apiaryName, role, invitedByName: invitedByName ?? 'Former member', createdAt };
}

/**
 * The signed-in user's pending invitations (Story_004, AC1/AC4). Matched on the account email
 * by the server, so invitations made before registering show up too.
 */
export async function getMyInvitations(): Promise<MyInvitation[]> {
  const { data, error } = await supabase.rpc('my_invitations');
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseMyInvitation);
}

/**
 * Accepts an invitation: the user becomes a member with the invited role (Story_004, AC2).
 * Only works for a pending invitation to the user's own email (AC5), otherwise 'not_found'.
 */
export async function acceptInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase.rpc('accept_invitation', { p_invitation: invitationId });
  if (error !== null) throw toServiceError(error);
}

/** Declines an invitation; the owner sees it as declined (Story_004, AC3). Same checks as accepting. */
export async function declineInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase.rpc('decline_invitation', { p_invitation: invitationId });
  if (error !== null) throw toServiceError(error);
}

/**
 * Cancels a pending invitation (Story_006, AC2). Owner only; afterwards it can no longer be
 * accepted. A non-pending invitation gives 'not_found'.
 */
export async function cancelInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_invitation', { p_invitation: invitationId });
  if (error !== null) throw toServiceError(error);
}
