import type { FeedType, HiveAction, HiveActionType, Temperament } from '../types/HiveAction';

// Order of the type picker in the log form (Story_009).
export const ACTION_TYPES: HiveActionType[] = ['note', 'varroa_treatment', 'feeding', 'super_change', 'inspection'];

export const ACTION_TYPE_LABELS: Record<HiveActionType, string> = {
  note: 'Note',
  varroa_treatment: 'Varroa treatment',
  feeding: 'Feeding',
  super_change: 'Supers',
  inspection: 'Inspection',
};

export const FEED_TYPES: FeedType[] = ['sugar_syrup', 'fondant', 'honey', 'pollen', 'other'];

export const FEED_TYPE_LABELS: Record<FeedType, string> = {
  sugar_syrup: 'Sugar syrup',
  fondant: 'Fondant',
  honey: 'Honey',
  pollen: 'Pollen',
  other: 'Other',
};

export const TEMPERAMENTS: Temperament[] = ['calm', 'nervous', 'aggressive'];

export const TEMPERAMENT_LABELS: Record<Temperament, string> = {
  calm: 'Calm',
  nervous: 'Nervous',
  aggressive: 'Aggressive',
};

/**
 * One-line summary of an action's details for the hive log (Story_009), e.g.
 * "2.5 L sugar syrup" or "Queen seen · no brood seen · calm". A note has no summary ('').
 */
export function actionSummary(action: HiveAction): string {
  switch (action.type) {
    case 'note':
      return '';
    case 'varroa_treatment':
      return `${action.details.product} · ${action.details.dose}`;
    case 'feeding':
      return `${action.details.amount} ${action.details.unit === 'l' ? 'L' : 'kg'} ${FEED_TYPE_LABELS[action.details.feedType].toLowerCase()}`;
    case 'super_change': {
      const { count, direction } = action.details;
      return `${count} ${count === 1 ? 'super' : 'supers'} ${direction}`;
    }
    case 'inspection': {
      const { isQueenSeen, isBroodSeen, temperament } = action.details;
      return [
        isQueenSeen ? 'Queen seen' : 'No queen seen',
        isBroodSeen ? 'eggs/brood seen' : 'no eggs/brood seen',
        TEMPERAMENT_LABELS[temperament].toLowerCase(),
      ].join(' · ');
    }
  }
}
