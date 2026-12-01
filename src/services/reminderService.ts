import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import type { Reminder, ReminderInput } from '../types/Reminder';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks one row from `apiary_reminders` and turns it into a Reminder (Story_012).
 * hive_id/hive_name are null for an apiary reminder and become undefined. A creator without
 * name and email (deleted account) is shown as "Former member".
 * Throws ServiceError('unknown') for any row that does not have the expected shape.
 */
export function parseReminder(row: unknown): Reminder {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const {
    id,
    hive_id: hiveId,
    hive_name: hiveName,
    title,
    due_date: dueDate,
    created_by_name: createdByName,
    created_at: createdAt,
  } = row;
  if (
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    typeof dueDate !== 'string' ||
    typeof createdAt !== 'string' ||
    (hiveId !== null && typeof hiveId !== 'string') ||
    (hiveName !== null && typeof hiveName !== 'string') ||
    (createdByName !== null && typeof createdByName !== 'string')
  ) {
    throw new ServiceError('unknown');
  }
  return {
    id,
    hiveId: hiveId ?? undefined,
    hiveName: hiveName ?? undefined,
    title,
    dueDate,
    createdByName: createdByName ?? 'Former member',
    createdAt,
  };
}

/**
 * Loads all reminders of one apiary: its own and those of its hives (Story_012, BR-REMIND-002).
 * The `apiary_reminders` function only returns rows to members and adds hive and creator names.
 * Unsorted: the screen sorts with sortReminders.
 */
export async function getApiaryReminders(apiaryId: string): Promise<Reminder[]> {
  const { data, error } = await supabase.rpc('apiary_reminders', { target_apiary: apiaryId });
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseReminder);
}

/**
 * Creates a reminder on one hive, or on the apiary when no hive is given (Story_012).
 * The database sets the creator and rejects read-only members ('forbidden') and invalid
 * titles ('invalid').
 */
export async function addReminder(apiaryId: string, input: ReminderInput): Promise<void> {
  const target = input.hiveId === undefined ? { apiary_id: apiaryId } : { hive_id: input.hiveId };
  const { error } = await supabase
    .from('reminders')
    .insert({ ...target, title: input.title.trim(), due_date: input.dueDate });
  if (error !== null) throw toServiceError(error);
}
