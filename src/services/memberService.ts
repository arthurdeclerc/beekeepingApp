import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import type { ApiaryRole } from '../types/Apiary';
import type { InvitableRole } from '../types/Invitation';
import type { Member } from '../types/Member';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiaryRole(value: unknown): value is ApiaryRole {
  return value === 'owner' || value === 'administrator' || value === 'contributor' || value === 'read_only';
}

/**
 * Checks one row of `apiary_members_overview()` (Story_005).
 * Throws ServiceError('unknown') when the row does not have the expected shape.
 */
export function parseMember(row: unknown): Member {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const { user_id: userId, name, role, is_me: isMe } = row;
  if (typeof userId !== 'string' || typeof name !== 'string' || !isApiaryRole(role) || typeof isMe !== 'boolean') {
    throw new ServiceError('unknown');
  }
  return { userId, name, role, isMe };
}

/**
 * The members of an apiary with name and role, owner first (Story_005, BR-MEMBER-006).
 * Only the owner may load this; anyone else gets ServiceError('forbidden').
 */
export async function getMembers(apiaryId: string): Promise<Member[]> {
  const { data, error } = await supabase.rpc('apiary_members_overview', { p_apiary: apiaryId });
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseMember);
}

/**
 * Changes a member's role (Story_005). The server only lets the owner do this, never on the
 * owner's own row and never to owner (BR-MEMBER-005). Throws ServiceError, e.g. 'forbidden'.
 */
export async function changeMemberRole(apiaryId: string, userId: string, role: InvitableRole): Promise<void> {
  const { error } = await supabase.rpc('change_member_role', { p_apiary: apiaryId, p_user: userId, p_role: role });
  if (error !== null) throw toServiceError(error);
}

/**
 * Removes a member from an apiary; they lose all access at once (Story_006, AC1). Owner only;
 * the owner can never be removed (BR-MEMBER-005). Throws ServiceError, e.g. 'forbidden'.
 */
export async function removeMember(apiaryId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_member', { p_apiary: apiaryId, p_user: userId });
  if (error !== null) throw toServiceError(error);
}

/**
 * The signed-in member leaves an apiary and loses access at once (Story_007, AC1). The owner
 * cannot leave (BR-MEMBER-005): the server refuses with 'owner_cannot_leave'.
 */
export async function leaveApiary(apiaryId: string): Promise<void> {
  const { error } = await supabase.rpc('leave_apiary', { p_apiary: apiaryId });
  if (error !== null) throw toServiceError(error);
}
