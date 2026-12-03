/** A follow-up task on a hive or a whole apiary (ENT-004, Story_012). */
export interface Reminder {
  id: string;
  // Set for a hive reminder; undefined for a reminder on the whole apiary.
  hiveId: string | undefined;
  hiveName: string | undefined;
  title: string;
  // Calendar date, YYYY-MM-DD.
  dueDate: string;
  // Display name, or email when the creator has no name (DEC-005).
  createdByName: string;
  createdAt: string;
  // Story_013: set once the reminder is done; undefined while it is open.
  doneByName: string | undefined;
  doneAt: string | undefined;
}

/** What the reminder form saves; hiveId undefined means the whole apiary. */
export interface ReminderInput {
  title: string;
  dueDate: string;
  hiveId: string | undefined;
}

/** Story_015: the action types that get a follow-up suggestion (BR-LOG-005). */
export type FollowUpType = 'varroa_treatment' | 'feeding' | 'inspection';

/** Story_015: a user's follow-up days per type (ENT-004b), 1-365. */
export type ReminderDefaults = Record<FollowUpType, number>;
