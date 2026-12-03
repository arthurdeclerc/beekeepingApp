import { todayIsoDate } from './hiveActionValidation';
import type { HiveActionType } from '../types/HiveAction';
import type { FollowUpType, ReminderDefaults } from '../types/Reminder';

// Story_015 (OQ-022): the same bounds as the database check (migration 017).
export const MIN_FOLLOW_UP_DAYS = 1;
export const MAX_FOLLOW_UP_DAYS = 365;

// Order of the fields in Settings.
export const FOLLOW_UP_TYPES: FollowUpType[] = ['varroa_treatment', 'feeding', 'inspection'];

// OQ-010: used when the user saved no value of their own (Story_014/015).
export const DEFAULT_FOLLOW_UP_DAYS: ReminderDefaults = { varroa_treatment: 14, feeding: 7, inspection: 9 };

const FOLLOW_UP_TITLES: Record<FollowUpType, string> = {
  varroa_treatment: 'Check varroa after treatment',
  feeding: 'Check food stores',
  inspection: 'Next inspection',
};

/** True for the types that get a follow-up; note and supers do not (BR-LOG-005). */
export function isFollowUpType(type: HiveActionType): type is FollowUpType {
  return FOLLOW_UP_TYPES.some((candidate) => candidate === type);
}

/**
 * Adds whole days to a YYYY-MM-DD date in the calendar (Story_014). The Date constructor rolls
 * over months and years (2026-12-25 + 14 = 2027-01-08) and handles leap years.
 */
export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return todayIsoDate(new Date(year, month - 1, day + days));
}

/**
 * The follow-up reminder to suggest after saving a log entry (Story_014, BR-LOG-005): title and
 * due date = action date + the user's days for that type (Story_015; 14/7/9 by default).
 * Undefined for types without a follow-up (note, supers).
 */
export function suggestFollowUp(
  type: HiveActionType,
  actionDate: string,
  defaults: ReminderDefaults = DEFAULT_FOLLOW_UP_DAYS,
): { title: string; dueDate: string } | undefined {
  if (!isFollowUpType(type)) return undefined;
  return { title: FOLLOW_UP_TITLES[type], dueDate: addDays(actionDate, defaults[type]) };
}

/** Story_015, BR-REMIND-003: a whole number from 1 to 365 typed by the user, else undefined. */
export function parseFollowUpDays(text: string): number | undefined {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const days = Number(trimmed);
  return days >= MIN_FOLLOW_UP_DAYS && days <= MAX_FOLLOW_UP_DAYS ? days : undefined;
}

/**
 * Story_015, AC2: checks the three Settings fields. Returns an error per invalid field, and the
 * days only when all three are whole numbers from 1 to 365.
 */
export function validateFollowUpDays(texts: Record<FollowUpType, string>): {
  errors: Partial<Record<FollowUpType, string>>;
  defaults: ReminderDefaults | undefined;
} {
  const errors: Partial<Record<FollowUpType, string>> = {};
  const defaults = { ...DEFAULT_FOLLOW_UP_DAYS };
  for (const type of FOLLOW_UP_TYPES) {
    const days = parseFollowUpDays(texts[type]);
    if (days === undefined) errors[type] = `Enter a whole number from ${MIN_FOLLOW_UP_DAYS} to ${MAX_FOLLOW_UP_DAYS}.`;
    else defaults[type] = days;
  }
  return { errors, defaults: Object.keys(errors).length === 0 ? defaults : undefined };
}
