import { todayIsoDate } from './hiveActionValidation';
import type { HiveActionType } from '../types/HiveAction';

// Story_014, OQ-010: default follow-up days and titles per action type. Story_015 lets each user
// change the days; types without an entry (note, supers) get no suggestion (BR-LOG-005).
const FOLLOW_UPS: Partial<Record<HiveActionType, { days: number; title: string }>> = {
  varroa_treatment: { days: 14, title: 'Check varroa after treatment' },
  feeding: { days: 7, title: 'Check food stores' },
  inspection: { days: 9, title: 'Next inspection' },
};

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
 * due date = action date + default days. Undefined for types without a follow-up (note, supers).
 */
export function suggestFollowUp(
  type: HiveActionType,
  actionDate: string,
): { title: string; dueDate: string } | undefined {
  const followUp = FOLLOW_UPS[type];
  if (followUp === undefined) return undefined;
  return { title: followUp.title, dueDate: addDays(actionDate, followUp.days) };
}
