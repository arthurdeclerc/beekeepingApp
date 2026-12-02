import { isValidIsoDate } from './hiveActionValidation';
import type { Reminder, ReminderInput } from '../types/Reminder';

// Story_012 (agreed 2026-12-01); the database checks the same limit (migration 015).
export const MAX_REMINDER_TITLE_LENGTH = 100;

export type ReminderFormErrors = Partial<Record<'title' | 'dueDate', string>>;

/**
 * Checks the reminder form (Story_012): title 1-100 characters after trimming, and a real date.
 * Any date is allowed, also in the past (agreed 2026-12-01). Returns the field errors, and the
 * input only when there are none.
 */
export function validateReminderForm(form: ReminderInput): {
  errors: ReminderFormErrors;
  input: ReminderInput | undefined;
} {
  const errors: ReminderFormErrors = {};
  const title = form.title.trim();
  if (title.length === 0) errors.title = 'Enter a title.';
  else if (title.length > MAX_REMINDER_TITLE_LENGTH) {
    errors.title = `Keep the title under ${MAX_REMINDER_TITLE_LENGTH} characters.`;
  }
  if (!isValidIsoDate(form.dueDate)) errors.dueDate = 'Enter a date as YYYY-MM-DD.';
  if (Object.keys(errors).length > 0) return { errors, input: undefined };
  return { errors, input: { ...form, title } };
}

/** A reminder is overdue once its due date is before today; due today is not overdue yet. */
export function isOverdue(reminder: Reminder, today: string): boolean {
  return reminder.dueDate < today;
}

/**
 * Story_012 AC2: overdue first, then upcoming. Sorting by due date (oldest first) gives exactly
 * that; equal dates keep the order they were created in. ISO dates compare as strings.
 */
export function sortReminders(reminders: Reminder[]): Reminder[] {
  return [...reminders].sort(
    (a, b) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt),
  );
}

/**
 * Story_013 AC1: open reminders first (overdue first, as sortReminders), then the done ones in
 * their own section, most recently finished first.
 */
export function splitReminders(reminders: Reminder[]): { open: Reminder[]; done: Reminder[] } {
  const open = sortReminders(reminders.filter((reminder) => reminder.doneAt === undefined));
  const done = reminders
    .filter((reminder) => reminder.doneAt !== undefined)
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''));
  return { open, done };
}
