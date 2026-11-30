import type { NoteInput } from '../types/HiveAction';

export const MAX_NOTE_LENGTH = 2000;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date as YYYY-MM-DD in the device's time zone: the default action date (Story_008). */
export function todayIsoDate(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** True for a real calendar date written as YYYY-MM-DD (rejects e.g. 2026-02-30). */
export function isValidIsoDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export interface NoteErrors {
  actionDate?: string;
  note?: string;
}

/**
 * Checks the note form (Story_008): a valid date and a note text of 1 to 2000 characters.
 * The database checks the text again. Returns one message per invalid field.
 */
export function validateNote(input: NoteInput): NoteErrors {
  const errors: NoteErrors = {};
  if (!isValidIsoDate(input.actionDate)) errors.actionDate = 'Enter a date as YYYY-MM-DD.';
  const length = input.note.trim().length;
  if (length === 0) errors.note = 'Write a note.';
  else if (length > MAX_NOTE_LENGTH) errors.note = `Keep the note under ${MAX_NOTE_LENGTH} characters.`;
  return errors;
}
