import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';

/**
 * Reads the signed-in user's own display name from `profiles` (Story_002, DEC-005).
 * RLS only returns the caller's own row. Returns '' when no name is set yet.
 */
export async function getMyDisplayName(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('user_id', userId)
    .maybeSingle();

  if (error !== null) throw toServiceError(error);
  if (data === null) return '';
  const name: unknown = data.display_name;
  if (typeof name !== 'string') throw new ServiceError('unknown');
  return name;
}

/**
 * Saves the signed-in user's display name (Story_002, DEC-005). The name is trimmed; the
 * database rejects an empty name and anything over 50 characters (migration 004/005).
 * Returns the stored name. Throws ServiceError, e.g. 'forbidden' or 'invalid'.
 */
export async function updateMyDisplayName(userId: string, displayName: string): Promise<string> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: displayName.trim() })
    .eq('user_id', userId)
    .select('display_name')
    .single();

  if (error !== null) throw toServiceError(error);
  const name: unknown = data.display_name;
  if (typeof name !== 'string') throw new ServiceError('unknown');
  return name;
}
