import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import { DEFAULT_FOLLOW_UP_DAYS, FOLLOW_UP_TYPES } from '../utils/reminderSuggestion';
import type { FollowUpType, Reminder, ReminderDefaults, ReminderInput } from '../types/Reminder';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks one row from `apiary_reminders` and turns it into a Reminder (Story_012).
 * hive_id/hive_name are null for an apiary reminder and become undefined. A creator without
 * name and email (deleted account) is shown as "Former member". done_by_name/done_at are null
 * while the reminder is open (Story_013).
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
    done_by_name: doneByName,
    done_at: doneAt,
  } = row;
  if (
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    typeof dueDate !== 'string' ||
    typeof createdAt !== 'string' ||
    (hiveId !== null && typeof hiveId !== 'string') ||
    (hiveName !== null && typeof hiveName !== 'string') ||
    (createdByName !== null && typeof createdByName !== 'string') ||
    (doneByName !== null && typeof doneByName !== 'string') ||
    (doneAt !== null && typeof doneAt !== 'string')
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
    doneByName: doneByName ?? undefined,
    doneAt: doneAt ?? undefined,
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
 * Creates a reminder on one hive, or on the apiary when no hive is given (Story_012), and returns
 * its id (Story_021: the notification is kept under it). The database sets the creator and rejects
 * read-only members ('forbidden') and invalid titles ('invalid').
 */
export async function addReminder(apiaryId: string, input: ReminderInput): Promise<string> {
  const target = input.hiveId === undefined ? { apiary_id: apiaryId } : { hive_id: input.hiveId };
  const { data, error } = await supabase
    .from('reminders')
    .insert({ ...target, title: input.title.trim(), due_date: input.dueDate })
    .select('id')
    .single();
  if (error !== null) throw toServiceError(error);
  if (typeof data?.id !== 'string') throw new ServiceError('unknown');
  return data.id;
}

/**
 * Marks a reminder as done (Story_013, AC1). The server records the caller and the time.
 * Read-only members and outsiders get 'forbidden'; an already done reminder gives 'invalid'.
 */
export async function completeReminder(reminderId: string): Promise<void> {
  const { error } = await supabase.rpc('complete_reminder', { p_reminder: reminderId });
  if (error !== null) throw toServiceError(error);
}

/**
 * Deletes a reminder for everyone (Story_013, AC2). RLS only lets contributor+ delete; a blocked
 * delete removes 0 rows and is reported as ServiceError('forbidden') (AC3).
 */
export async function deleteReminder(reminderId: string): Promise<void> {
  const { data, error } = await supabase.from('reminders').delete().eq('id', reminderId).select('id');
  if (error !== null) throw toServiceError(error);
  if (data.length === 0) throw new ServiceError('forbidden');
}

/**
 * Checks the caller's `reminder_defaults` rows and lays them over 14/7/9 (Story_015): a type
 * without a row keeps its default. Throws ServiceError('unknown') for a row with a wrong shape.
 */
export function parseReminderDefaults(rows: unknown): ReminderDefaults {
  if (!Array.isArray(rows)) throw new ServiceError('unknown');
  const defaults = { ...DEFAULT_FOLLOW_UP_DAYS };
  for (const row of rows) {
    if (!isRecord(row)) throw new ServiceError('unknown');
    const { action_type: type, days } = row;
    const followUpType = FOLLOW_UP_TYPES.find((candidate) => candidate === type);
    if (followUpType === undefined || typeof days !== 'number') throw new ServiceError('unknown');
    defaults[followUpType] = days;
  }
  return defaults;
}

/** Loads the signed-in user's follow-up days (Story_015). RLS only returns their own rows (AC3). */
export async function getMyReminderDefaults(): Promise<ReminderDefaults> {
  const { data, error } = await supabase.from('reminder_defaults').select('action_type, days');
  if (error !== null) throw toServiceError(error);
  return parseReminderDefaults(data);
}

/**
 * Saves all three follow-up days for the signed-in user (Story_015): one upsert, so a first save
 * inserts and later saves update. The database takes the user from the session and rejects days
 * outside 1-365 ('invalid', AC2).
 */
export async function saveMyReminderDefaults(defaults: ReminderDefaults): Promise<void> {
  const rows = FOLLOW_UP_TYPES.map((type: FollowUpType) => ({ action_type: type, days: defaults[type] }));
  const { error } = await supabase.from('reminder_defaults').upsert(rows, { onConflict: 'user_id,action_type' });
  if (error !== null) throw toServiceError(error);
}
