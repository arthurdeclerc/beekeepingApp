// Action types of the hive log (OQ-007, ADR004). Story_008 added notes; Story_009 the rest.
export type HiveActionType = 'note' | 'varroa_treatment' | 'feeding' | 'super_change' | 'inspection';

export type FeedType = 'sugar_syrup' | 'fondant' | 'honey' | 'pollen' | 'other';
export type FeedUnit = 'l' | 'kg';
export type SuperDirection = 'added' | 'removed';
export type Temperament = 'calm' | 'nervous' | 'aggressive';

export interface VarroaTreatmentDetails {
  product: string;
  dose: string;
}

export interface FeedingDetails {
  feedType: FeedType;
  amount: number;
  unit: FeedUnit;
}

export interface SuperChangeDetails {
  direction: SuperDirection;
  count: number;
}

export interface InspectionDetails {
  isQueenSeen: boolean;
  isBroodSeen: boolean;
  temperament: Temperament;
}

/** The type plus the fields that belong to it (Story_009, OQ-017). */
export type ActionDetails =
  | { type: 'note' }
  | { type: 'varroa_treatment'; details: VarroaTreatmentDetails }
  | { type: 'feeding'; details: FeedingDetails }
  | { type: 'super_change'; details: SuperChangeDetails }
  | { type: 'inspection'; details: InspectionDetails };

/** One entry in a hive's log (ENT-003). */
export type HiveAction = ActionDetails & {
  id: string;
  // Calendar date of the action, YYYY-MM-DD.
  actionDate: string;
  // Required for a note, optional for the other types ('' when empty).
  note: string;
  // Display name, or email when the author has no name (DEC-005).
  authorName: string;
  createdAt: string;
  // True when the signed-in user may edit or delete this entry (Story_010, BR-LOG-002/003).
  canManage: boolean;
};

/** What the log form saves. */
export type HiveActionInput = ActionDetails & {
  actionDate: string;
  note: string;
};
