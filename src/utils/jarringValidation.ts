import { isValidIsoDate, parseFeedAmount } from './hiveActionValidation';
import { jarsLeft, jarsText } from './honeyInventory';
import type { JarrableHarvest, Jarring, JarringInput } from '../types/Jarring';

/** What the form checks of a harvest: the jarring rules and its kg left (Story_019/025). */
type HarvestLimits = Pick<JarrableHarvest, 'id' | 'ownerId' | 'honeyType' | 'harvestYear' | 'remainingKg'>;

/** The jarring form; numbers stay text until they are validated. */
export interface JarringForm {
  jarringDate: string;
  // Chosen harvest id → kg used (text).
  kgTexts: Record<string, string>;
  // Jar size in grams (as text key) → number of jars (text); '' means none of that size.
  countTexts: Record<string, string>;
}

export interface JarringFormErrors {
  jarringDate?: string;
  // Per chosen harvest id.
  kg: Record<string, string>;
  // Per jar size.
  count: Record<string, string>;
  // Problems of the jarring as a whole.
  form?: string;
}

/**
 * INV-HONEY-003 (Story_019): harvests can only be jarred together when they have the same owner,
 * honey type and harvest year. Apiaries may differ (AC5).
 */
export function canJarTogether(a: HarvestLimits, b: HarvestLimits): boolean {
  return a.ownerId === b.ownerId && a.honeyType === b.honeyType && a.harvestYear === b.harvestYear;
}

export const HARVEST_GONE = 'A chosen harvest is no longer available. Choose again.';

/**
 * Story_037: the form without the chosen harvests that are not in `harvests` any more (used up,
 * deleted, or no access). The other kg and the jar counts stay; without any harvest left the counts
 * go too, as when the user unticks the last one. Returns the same form when nothing was dropped.
 */
export function dropGoneHarvests(form: JarringForm, harvests: Pick<JarrableHarvest, 'id'>[]): JarringForm {
  const chosen = Object.entries(form.kgTexts);
  const kept = chosen.filter(([id]) => harvests.some((harvest) => harvest.id === id));
  if (kept.length === chosen.length) return form;
  return { ...form, kgTexts: Object.fromEntries(kept), countTexts: kept.length === 0 ? {} : form.countTexts };
}

/** kg as whole grams, so 2-decimal kg and gram jar sizes compare without float errors. */
function kgToGrams(kg: number): number {
  return Math.round(kg * 100) * 10;
}

/** A jar count: '' is none, otherwise a whole number of 0 or more. Undefined when not valid. */
function parseCount(text: string): number | undefined {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  return /^\d+$/.test(trimmed) ? Number(trimmed) : undefined;
}

/**
 * Live totals for the info line under the form (OQ-023): grams in jars and grams of honey used.
 * Fields that are not valid (yet) count as 0.
 */
export function jarringTotals(form: JarringForm): { jarGrams: number; usedGrams: number } {
  const jarGrams = Object.entries(form.countTexts).reduce(
    (sum, [grams, text]) => sum + Number(grams) * (parseCount(text) ?? 0),
    0,
  );
  const usedGrams = Object.values(form.kgTexts).reduce((sum, text) => sum + kgToGrams(parseFeedAmount(text) ?? 0), 0);
  return { jarGrams, usedGrams };
}

/**
 * Checks the jarring form (Story_019) against the harvests it uses:
 * - a real date;
 * - at least one harvest, all jarrable together (INV-HONEY-003);
 * - kg used per harvest above 0 with 2 decimals, at most its remaining kg (INV-HONEY-004, AC2);
 * - jar counts are whole numbers, at least one jar;
 * - the jars weigh at most the kg used (OQ-023, AC3); less is fine.
 * Returns the errors, and the input only when there are none. create_jarring checks it all again.
 */
export function validateJarringForm(
  form: JarringForm,
  harvests: HarvestLimits[],
): { errors: JarringFormErrors; input: JarringInput | undefined } {
  const errors: JarringFormErrors = { kg: {}, count: {} };
  if (!isValidIsoDate(form.jarringDate)) errors.jarringDate = 'Enter a date as YYYY-MM-DD.';

  const chosen = Object.keys(form.kgTexts).map((id) => harvests.find((harvest) => harvest.id === id));
  const sources: JarringInput['sources'] = [];
  for (const harvest of chosen) {
    if (harvest === undefined) {
      errors.form = HARVEST_GONE;
      continue;
    }
    const kg = parseFeedAmount(form.kgTexts[harvest.id]);
    if (kg === undefined) errors.kg[harvest.id] = 'Enter kg above 0 (2 decimals).';
    else if (kgToGrams(kg) > kgToGrams(harvest.remainingKg)) {
      errors.kg[harvest.id] = `Only ${harvest.remainingKg} kg left in this harvest.`;
    } else sources.push({ harvestId: harvest.id, kg });
  }
  const known = chosen.filter((harvest): harvest is HarvestLimits => harvest !== undefined);
  if (known.some((harvest) => !canJarTogether(harvest, known[0]))) {
    errors.form = 'Only harvests of the same owner, honey type and year can be jarred together.';
  }

  const lines: JarringInput['lines'] = [];
  for (const [grams, text] of Object.entries(form.countTexts)) {
    const count = parseCount(text);
    if (count === undefined) errors.count[grams] = 'Enter a whole number of jars.';
    else if (count > 0) lines.push({ grams: Number(grams), count });
  }

  const hasFieldErrors = Object.keys(errors.kg).length > 0 || Object.keys(errors.count).length > 0;
  if (errors.form === undefined && !hasFieldErrors) {
    const { jarGrams, usedGrams } = jarringTotals(form);
    if (chosen.length === 0) errors.form = 'Choose at least one harvest.';
    else if (lines.length === 0) errors.form = 'Enter how many jars you filled.';
    else if (jarGrams > usedGrams) {
      errors.form = `The jars hold ${jarGrams / 1000} kg, more than the ${usedGrams / 1000} kg of honey used.`;
    }
  }

  const isValid = errors.jarringDate === undefined && errors.form === undefined && !hasFieldErrors;
  return { errors, input: isValid ? { jarringDate: form.jarringDate, sources, lines } : undefined };
}

/** Story_025: the edit form filled with a saved jarring: its date, kg per source and jars per size. */
export function toJarringForm(jarring: Jarring): JarringForm {
  return {
    jarringDate: jarring.jarringDate,
    kgTexts: Object.fromEntries(jarring.sources.map((source) => [source.harvestId, String(source.kgUsed)])),
    countTexts: Object.fromEntries(jarring.lines.map((line) => [String(line.grams), String(line.count)])),
  };
}

/**
 * Checks the edit form of a saved jarring (Story_025) with the jarring rules of Story_019:
 * - each source may use what is left on its harvest plus what this jarring already used;
 * - a jar size can't go below the jars of that size already removed (Story_022, AC4);
 * - the jars weigh at most the kg used (OQ-023).
 * The harvests stay those of the jarring (OQ-030), so every source is in the form.
 * update_jarring checks it all again under a lock.
 */
export function validateJarringEdit(
  form: JarringForm,
  jarring: Jarring,
): { errors: JarringFormErrors; input: JarringInput | undefined } {
  const limits: HarvestLimits[] = jarring.sources.map((source) => ({
    id: source.harvestId,
    ownerId: jarring.ownerId,
    honeyType: jarring.honeyType,
    harvestYear: jarring.harvestYear,
    remainingKg: (kgToGrams(source.kgLeft) + kgToGrams(source.kgUsed)) / 1000,
  }));
  const result = validateJarringForm(form, limits);
  for (const { grams, filled, left } of jarsLeft(jarring)) {
    const removed = filled - left;
    const count = parseCount(form.countTexts[String(grams)] ?? '');
    if (removed > 0 && count !== undefined && count < removed) {
      result.errors.count[String(grams)] = `You already removed ${jarsText(removed)} of this size; undo that first.`;
    }
  }
  const hasRemovedErrors = Object.keys(result.errors.count).length > 0;
  return { errors: result.errors, input: hasRemovedErrors ? undefined : result.input };
}
