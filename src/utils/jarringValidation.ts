import { isValidIsoDate, parseFeedAmount } from './hiveActionValidation';
import type { JarrableHarvest, JarringInput } from '../types/Jarring';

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
export function canJarTogether(a: JarrableHarvest, b: JarrableHarvest): boolean {
  return a.ownerId === b.ownerId && a.honeyType === b.honeyType && a.harvestYear === b.harvestYear;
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
  harvests: JarrableHarvest[],
): { errors: JarringFormErrors; input: JarringInput | undefined } {
  const errors: JarringFormErrors = { kg: {}, count: {} };
  if (!isValidIsoDate(form.jarringDate)) errors.jarringDate = 'Enter a date as YYYY-MM-DD.';

  const chosen = Object.keys(form.kgTexts).map((id) => harvests.find((harvest) => harvest.id === id));
  const sources: JarringInput['sources'] = [];
  for (const harvest of chosen) {
    if (harvest === undefined) {
      errors.form = 'A chosen harvest is no longer available. Choose again.';
      continue;
    }
    const kg = parseFeedAmount(form.kgTexts[harvest.id]);
    if (kg === undefined) errors.kg[harvest.id] = 'Enter kg above 0 (2 decimals).';
    else if (kgToGrams(kg) > kgToGrams(harvest.remainingKg)) {
      errors.kg[harvest.id] = `Only ${harvest.remainingKg} kg left in this harvest.`;
    } else sources.push({ harvestId: harvest.id, kg });
  }
  const known = chosen.filter((harvest): harvest is JarrableHarvest => harvest !== undefined);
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
