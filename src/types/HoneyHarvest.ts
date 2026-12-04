import type { HiveAction } from './HiveAction';

// DEC-004: the fixed honey types (ENT-005).
export type HoneyType = 'spring' | 'summer' | 'heather' | 'forest' | 'other';

/** A honey harvest on a hive (ENT-005, Story_017); shown in the hive log (DEC-003). */
export interface HoneyHarvest {
  // Tells it apart from a HiveAction in the merged hive log.
  type: 'honey_harvest';
  id: string;
  // Calendar date, YYYY-MM-DD.
  harvestDate: string;
  kg: number;
  honeyType: HoneyType;
  // YYYY-NN with YYYY = harvest year, unique per owner (INV-HONEY-001).
  lotNumber: string;
  // Display name, or email when the author has no name (DEC-005).
  authorName: string;
  createdAt: string;
  // True when the signed-in user may edit or delete it (same rights as log entries).
  canManage: boolean;
  // kg already in jars (Story_019); above 0 locks type, year and deleting, and kg can't go lower.
  kgUsed: number;
  // Story_016, BR-MOVE-004: the apiary the harvest was made in, only when the hive has moved since.
  harvestedIn: string | undefined;
}

/** What the harvest form saves; the lot number is set by the server on create, editable later. */
export interface HoneyHarvestInput {
  harvestDate: string;
  kg: number;
  honeyType: HoneyType;
  lotNumber: string | undefined;
}

/** One entry of the hive log: a log action or a harvest (Story_017, ADR004). */
export type HiveLogEntry = HiveAction | HoneyHarvest;
