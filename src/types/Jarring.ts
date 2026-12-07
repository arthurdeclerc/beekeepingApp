import type { HoneyType } from './HoneyHarvest';

/** A harvest the signed-in user may jar that still has honey left (Story_019, BR-STOCK-001). */
export interface JarrableHarvest {
  id: string;
  lotNumber: string;
  honeyType: HoneyType;
  harvestYear: number;
  // Calendar date, YYYY-MM-DD.
  harvestDate: string;
  kg: number;
  // kg minus what earlier jarrings used (INV-HONEY-004).
  remainingKg: number;
  // Names at harvest time; they stay after the hive or apiary is deleted.
  hiveName: string;
  apiaryName: string;
  ownerId: string;
  // Display name, or email when the owner has no name (DEC-005).
  ownerName: string;
}

/** What create_jarring saves (ENT-007): kg used per harvest and the jars filled per size. */
export interface JarringInput {
  // Calendar date, YYYY-MM-DD.
  jarringDate: string;
  sources: { harvestId: string; kg: number }[];
  lines: { grams: number; count: number }[];
}

/** One harvest a jarring took honey from, with the names at harvest time (Story_020, AC4). */
export interface JarringSource {
  // Story_025: the harvest, so the edit screen can send the kg per source.
  harvestId: string;
  lotNumber: string;
  hiveName: string;
  // True when the hive was deleted later (BR-STOCK-003).
  hiveDeleted: boolean;
  // undefined when the apiary was deleted later (BR-STOCK-003).
  apiaryId: string | undefined;
  apiaryName: string;
  kgUsed: number;
  // Story_025: kg still left on the harvest after all its jarrings (INV-HONEY-004).
  kgLeft: number;
}

// Story_022: why jars left the stock.
export type RemovalReason = 'sold' | 'gift' | 'own_use' | 'broken';

/** Jars taken out of one jarring (Story_022, ADR005 stock_removals). */
export interface JarRemoval {
  id: string;
  grams: number;
  count: number;
  reason: RemovalReason;
  // Display name, email, or 'Former member' once that account is gone (DEC-005).
  removedByName: string;
  // ISO timestamp.
  removedAt: string;
}

/** What remove_jars saves (Story_022). */
export interface JarRemovalInput {
  jarringId: string;
  grams: number;
  count: number;
  reason: RemovalReason;
}

/** A saved jarring as the honey inventory shows it (ENT-007, Story_020). */
export interface Jarring {
  id: string;
  ownerId: string;
  // Display name, or email when the owner has no name (DEC-005).
  ownerName: string;
  // Calendar date, YYYY-MM-DD.
  jarringDate: string;
  honeyType: HoneyType;
  harvestYear: number;
  lines: { grams: number; count: number }[];
  sources: JarringSource[];
  // Story_022: newest first.
  removals: JarRemoval[];
  // Story_025: the user may jar every source harvest, so may edit or delete it (BR-STOCK-001).
  canEdit: boolean;
}
