import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import type { InvitableRole, Invitation, InvitationStatus } from '../types/Invitation';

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
 * The pending invitations of one apiary, newest first (Story_003). RLS only returns them to
 * the apiary's owner; other members get an empty list.
 */
export async function getPendingInvitations(apiaryId: string): Promise<Invitation[]> {
  const { data, error } = await supabase
    .from('apiary_invitations')
    .select(INVITATION_COLUMNS)
    .eq('apiary_id', apiaryId)
    .eq('status', 'pending')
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
