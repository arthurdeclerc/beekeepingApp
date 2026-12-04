import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';

/**
 * Checks the caller's `jar_sizes` rows and returns the grams (Story_018). The query sorts them
 * smallest first. Throws ServiceError('unknown') for a row with a wrong shape.
 */
export function parseJarSizes(rows: unknown): number[] {
  if (!Array.isArray(rows)) throw new ServiceError('unknown');
  return rows.map((row: unknown) => {
    const grams: unknown = typeof row === 'object' && row !== null && 'grams' in row ? row.grams : undefined;
    if (typeof grams !== 'number' || !Number.isInteger(grams)) throw new ServiceError('unknown');
    return grams;
  });
}

/** Loads the signed-in user's jar sizes (Story_018). RLS only returns their own rows. */
export async function getMyJarSizes(): Promise<number[]> {
  const { data, error } = await supabase.from('jar_sizes').select('grams').order('grams');
  if (error !== null) throw toServiceError(error);
  return parseJarSizes(data);
}

/**
 * Adds a jar size for the signed-in user (Story_018, AC2). The owner comes from the session.
 * The database rejects 0 or less ('invalid') and a size the user already has ('duplicate').
 */
export async function addJarSize(grams: number): Promise<void> {
  const { error } = await supabase.from('jar_sizes').insert({ grams });
  if (error !== null) throw toServiceError(error);
}

/**
 * Removes one of the signed-in user's jar sizes (Story_018, AC4). It is only hidden for new
 * jarrings (OQ-018): stock keeps its own grams. Throws 'not_found' when nothing was removed
 * (already removed elsewhere).
 */
export async function removeJarSize(grams: number): Promise<void> {
  const { data, error } = await supabase.from('jar_sizes').delete().eq('grams', grams).select('grams');
  if (error !== null) throw toServiceError(error);
  if (data.length === 0) throw new ServiceError('not_found');
}
