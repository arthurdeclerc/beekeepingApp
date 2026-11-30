// Story_008 starts with notes; Story_009 adds the other action types (ADR004).
export type HiveActionType = 'note';

/** One entry in a hive's log (ENT-003). */
export interface HiveAction {
  id: string;
  type: HiveActionType;
  // Calendar date of the action, YYYY-MM-DD.
  actionDate: string;
  note: string;
  // Display name, or email when the author has no name (DEC-005).
  authorName: string;
  createdAt: string;
}

export interface NoteInput {
  actionDate: string;
  note: string;
}
