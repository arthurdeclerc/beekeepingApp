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
