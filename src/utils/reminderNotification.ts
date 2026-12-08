// Story_021: the time of day of a reminder notification, per device (Arthur, 2026-12-08).
export const DEFAULT_NOTIFICATION_TIME = '08:00';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A stored notification time, or 08:00 when nothing (valid) is stored on this device. */
export function parseNotificationTime(value: unknown): string {
  return typeof value === 'string' && TIME_PATTERN.test(value) ? value : DEFAULT_NOTIFICATION_TIME;
}

/** The Settings field: a 24-hour time as HH:MM (e.g. 08:00). Returns the error text, or undefined. */
export function validateNotificationTime(text: string): string | undefined {
  return TIME_PATTERN.test(text.trim()) ? undefined : 'Enter a time as HH:MM, for example 08:00.';
}

/**
 * When the notification of a reminder fires (Story_021, BR-REMIND-001): its due date at the
 * device's notification time, in the phone's own time zone.
 */
export function notificationDate(dueDate: string, time: string): Date {
  const [year, month, day] = dueDate.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

/**
 * Only a moment still to come gets a notification. A reminder due today whose time already
 * passed, or an overdue one, gets none: it is in the list (Arthur, 2026-12-08).
 */
export function shouldNotify(at: Date, now: Date): boolean {
  return at.getTime() > now.getTime();
}
