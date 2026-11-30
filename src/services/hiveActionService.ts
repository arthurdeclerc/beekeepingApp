import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import type { HiveAction, NoteInput } from '../types/HiveAction';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks one row from `hive_log` and turns it into a HiveAction (Story_008).
 * The database answer is untyped, so every field is checked instead of assumed.
 * An author without name and email (deleted account) is shown as "Former member".
 * Throws ServiceError('unknown') for any row that does not have the expected shape.
 */
export function parseHiveAction(row: unknown): HiveAction {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const { id, type, action_date: actionDate, note, author_name: authorName, created_at: createdAt } = row;
  if (
    typeof id !== 'string' ||
    type !== 'note' ||
    typeof actionDate !== 'string' ||
    typeof note !== 'string' ||
    typeof createdAt !== 'string' ||
    (authorName !== null && typeof authorName !== 'string')
  ) {
    throw new ServiceError('unknown');
  }
  return { id, type, actionDate, note, authorName: authorName ?? 'Former member', createdAt };
}

/**
 * Loads the log of one hive, newest first (Story_008, CAP-006). The `hive_log` function
 * only returns rows to members of the hive's apiary (AC4) and adds the author's name.
 */
export async function getHiveLog(hiveId: string): Promise<HiveAction[]> {
  const { data, error } = await supabase.rpc('hive_log', { target_hive: hiveId });
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseHiveAction);
}

/**
 * Saves a note on a hive (Story_008). Author and time are set by the database (BR-LOG-001);
 * read-only members and empty notes are rejected there too (BR-LOG-004).
 * Throws ServiceError, e.g. 'forbidden' or 'invalid'.
 */
export async function addNote(hiveId: string, input: NoteInput): Promise<void> {
  const { error } = await supabase.from('hive_actions').insert({
    hive_id: hiveId,
    type: 'note',
    action_date: input.actionDate,
    note: input.note.trim(),
  });
  if (error !== null) throw toServiceError(error);
}
