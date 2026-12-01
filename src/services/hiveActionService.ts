import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import type { ActionDetails, HiveAction, HiveActionInput } from '../types/HiveAction';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function oneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

/**
 * Checks the `type` and `details` columns of a log row and returns the typed details
 * (Story_009, ADR004). The database already validates them on insert; this guards the app
 * against anything unexpected. Throws ServiceError('unknown') when they do not match.
 */
export function parseActionDetails(type: unknown, details: unknown): ActionDetails {
  if (type === 'note') return { type };
  if (!isRecord(details)) throw new ServiceError('unknown');

  if (type === 'varroa_treatment') {
    const { product, dose } = details;
    if (typeof product === 'string' && typeof dose === 'string') {
      return { type, details: { product, dose } };
    }
  }
  if (type === 'feeding') {
    const { feed_type: feedType, amount, unit } = details;
    if (
      oneOf(feedType, ['sugar_syrup', 'fondant', 'honey', 'pollen', 'other'] as const) &&
      typeof amount === 'number' &&
      oneOf(unit, ['l', 'kg'] as const)
    ) {
      return { type, details: { feedType, amount, unit } };
    }
  }
  if (type === 'super_change') {
    const { direction, count } = details;
    if (oneOf(direction, ['added', 'removed'] as const) && typeof count === 'number') {
      return { type, details: { direction, count } };
    }
  }
  if (type === 'inspection') {
    const { queen_seen: isQueenSeen, brood_seen: isBroodSeen, temperament } = details;
    if (
      typeof isQueenSeen === 'boolean' &&
      typeof isBroodSeen === 'boolean' &&
      oneOf(temperament, ['calm', 'nervous', 'aggressive'] as const)
    ) {
      return { type, details: { isQueenSeen, isBroodSeen, temperament } };
    }
  }
  throw new ServiceError('unknown');
}

/**
 * Turns the typed details into the `details` column (snake_case keys) that the database
 * check `hive_action_details_valid` expects (Story_009). A note has no details.
 */
export function toDetailsColumn(action: ActionDetails): Record<string, string | number | boolean> {
  switch (action.type) {
    case 'note':
      return {};
    case 'varroa_treatment':
      return { product: action.details.product.trim(), dose: action.details.dose.trim() };
    case 'feeding':
      return { feed_type: action.details.feedType, amount: action.details.amount, unit: action.details.unit };
    case 'super_change':
      return { direction: action.details.direction, count: action.details.count };
    case 'inspection':
      return {
        queen_seen: action.details.isQueenSeen,
        brood_seen: action.details.isBroodSeen,
        temperament: action.details.temperament,
      };
  }
}

/**
 * Checks one row from `hive_log` and turns it into a HiveAction (Story_008, Story_009).
 * The database answer is untyped, so every field is checked instead of assumed.
 * An author without name and email (deleted account) is shown as "Former member".
 * Throws ServiceError('unknown') for any row that does not have the expected shape.
 */
export function parseHiveAction(row: unknown): HiveAction {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const {
    id,
    type,
    details,
    action_date: actionDate,
    note,
    author_name: authorName,
    created_at: createdAt,
    can_manage: canManage,
  } = row;
  if (
    typeof id !== 'string' ||
    typeof canManage !== 'boolean' ||
    typeof actionDate !== 'string' ||
    typeof note !== 'string' ||
    typeof createdAt !== 'string' ||
    (authorName !== null && typeof authorName !== 'string')
  ) {
    throw new ServiceError('unknown');
  }
  return {
    ...parseActionDetails(type, details),
    id,
    actionDate,
    note,
    authorName: authorName ?? 'Former member',
    createdAt,
    canManage,
  };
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
 * Saves one log entry of any type on a hive (Story_008, Story_009). Author and time are set by
 * the database (BR-LOG-001); read-only members, empty notes and invalid details are rejected
 * there too (BR-LOG-004, migration 007). Throws ServiceError, e.g. 'forbidden' or 'invalid'.
 */
export async function addAction(hiveId: string, input: HiveActionInput): Promise<void> {
  const { error } = await supabase.from('hive_actions').insert({
    hive_id: hiveId,
    type: input.type,
    action_date: input.actionDate,
    note: input.note.trim(),
    details: toDetailsColumn(input),
  });
  if (error !== null) throw toServiceError(error);
}

/**
 * Saves changes to an existing log entry: date, note and details (Story_010). The type, hive and
 * author never change. RLS only lets the author (contributor+) or an owner/administrator update
 * (BR-LOG-002/003); a blocked update changes 0 rows, which is reported as ServiceError('forbidden').
 */
export async function updateAction(actionId: string, input: HiveActionInput): Promise<void> {
  const { data, error } = await supabase
    .from('hive_actions')
    .update({ action_date: input.actionDate, note: input.note.trim(), details: toDetailsColumn(input) })
    .eq('id', actionId)
    .select('id');
  if (error !== null) throw toServiceError(error);
  if (data.length === 0) throw new ServiceError('forbidden');
}

/**
 * Deletes a log entry (Story_010). Same rights as updateAction; a blocked delete removes
 * 0 rows and is reported as ServiceError('forbidden').
 */
export async function deleteAction(actionId: string): Promise<void> {
  const { data, error } = await supabase.from('hive_actions').delete().eq('id', actionId).select('id');
  if (error !== null) throw toServiceError(error);
  if (data.length === 0) throw new ServiceError('forbidden');
}

/**
 * Logs the same action on several hives of one apiary in one go (Story_011, CAP-007).
 * The `log_batch_action` function inserts one entry per hive in a single transaction, so
 * either every hive gets the entry or none does (BR-BATCH-001). It rejects an empty selection
 * (BR-BATCH-003), hives of another apiary, read-only callers and invalid details.
 * Returns the number of entries created. Throws ServiceError, e.g. 'invalid' or 'forbidden'.
 */
export async function logBatchAction(apiaryId: string, hiveIds: string[], input: HiveActionInput): Promise<number> {
  const { data, error } = await supabase.rpc('log_batch_action', {
    p_apiary: apiaryId,
    p_hive_ids: hiveIds,
    p_type: input.type,
    p_action_date: input.actionDate,
    p_note: input.note.trim(),
    p_details: toDetailsColumn(input),
  });
  if (error !== null) throw toServiceError(error);
  if (typeof data !== 'number') throw new ServiceError('unknown');
  return data;
}
