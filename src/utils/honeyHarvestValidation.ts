import { isValidIsoDate, parseFeedAmount } from './hiveActionValidation';
import type { HiveAction } from '../types/HiveAction';
import type { HiveLogEntry, HoneyHarvest, HoneyHarvestInput, HoneyType } from '../types/HoneyHarvest';

export const HONEY_TYPES: HoneyType[] = ['spring', 'summer', 'heather', 'forest', 'other'];

export const HONEY_TYPE_LABELS: Record<HoneyType, string> = {
  spring: 'Spring',
  summer: 'Summer',
  heather: 'Heather',
  forest: 'Forest',
  other: 'Other',
};

/** The harvest form; kg stays text until it is validated. */
export interface HarvestForm {
  harvestDate: string;
  kgText: string;
  honeyType: HoneyType;
  // '' on a new harvest: the server picks the next number.
  lotNumber: string;
}

export type HarvestFormErrors = Partial<Record<'harvestDate' | 'kg' | 'lotNumber', string>>;

/**
 * Story_017, INV-HONEY-001: YYYY-NN (two to five digits) where YYYY is the harvest year.
 * Same rule as the database check (migration 026, Story_038).
 */
export function isValidLotNumber(lotNumber: string, harvestDate: string): boolean {
  return /^\d{4}-\d{2,5}$/.test(lotNumber) && lotNumber.slice(0, 4) === harvestDate.slice(0, 4);
}

/** A saved harvest that is (partly) in jars (Story_019): kg used and the harvest year it keeps. */
export interface JarredHarvest {
  kgUsed: number;
  year: string;
}

/**
 * Checks the harvest form (Story_017): a real date; kg above 0 and at most 100 with 2 decimals
 * (INV-HONEY-002, the same rule as a feeding amount); on edit a valid lot number. Returns the
 * field errors, and the input only when there are none.
 * Story_019: for a harvest in jars, kg can't drop below the kg used and the year stays the same
 * (the database guard_jarred_harvest checks the same; the honey type is locked in the form).
 */
export function validateHarvestForm(
  form: HarvestForm,
  isEditing: boolean,
  jarred: JarredHarvest | undefined = undefined,
): { errors: HarvestFormErrors; input: HoneyHarvestInput | undefined } {
  const errors: HarvestFormErrors = {};
  if (!isValidIsoDate(form.harvestDate)) errors.harvestDate = 'Enter a date as YYYY-MM-DD.';
  const kg = parseFeedAmount(form.kgText);
  if (kg === undefined) errors.kg = 'Enter kg above 0 and up to 100 (2 decimals).';
  else if (jarred !== undefined && kg < jarred.kgUsed) {
    errors.kg = `${jarred.kgUsed} kg of this harvest is already in jars. Enter at least that.`;
  }
  if (jarred !== undefined && errors.harvestDate === undefined && form.harvestDate.slice(0, 4) !== jarred.year) {
    errors.harvestDate = `This harvest is in jars: keep a date in ${jarred.year}.`;
  }
  const lotNumber = form.lotNumber.trim();
  if (isEditing && !isValidLotNumber(lotNumber, form.harvestDate)) {
    errors.lotNumber = `Use YYYY-NN with the harvest year and 2 to 5 digits, e.g. ${form.harvestDate.slice(0, 4)}-01.`;
  }
  if (kg === undefined || Object.keys(errors).length > 0) return { errors, input: undefined };
  return {
    errors,
    input: { harvestDate: form.harvestDate, kg, honeyType: form.honeyType, lotNumber: isEditing ? lotNumber : undefined },
  };
}

/** The form filled in with a saved harvest, for editing it. */
export function toHarvestForm(harvest: HoneyHarvest): HarvestForm {
  return {
    harvestDate: harvest.harvestDate,
    kgText: String(harvest.kg),
    honeyType: harvest.honeyType,
    lotNumber: harvest.lotNumber,
  };
}

/**
 * Story_017 (ADR004): one hive log from the log actions and the harvests, newest date first;
 * on the same date the most recently created first, like the hive_log order.
 */
export function mergeHiveLog(actions: HiveAction[], harvests: HoneyHarvest[]): HiveLogEntry[] {
  const dateOf = (entry: HiveLogEntry) => (entry.type === 'honey_harvest' ? entry.harvestDate : entry.actionDate);
  return [...actions, ...harvests].sort(
    (a, b) => dateOf(b).localeCompare(dateOf(a)) || b.createdAt.localeCompare(a.createdAt),
  );
}
