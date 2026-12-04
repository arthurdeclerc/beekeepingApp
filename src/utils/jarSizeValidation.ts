/** Result of checking the "add a jar size" field: the grams, or the message to show. */
export type JarSizeCheck = { grams: number; error: undefined } | { grams: undefined; error: string };

/**
 * Story_018, AC3: a jar size is a whole number of grams above 0 that is not in the list yet.
 * The database enforces the same (check + primary key, migration 019); this gives the clear message.
 * Leading zeros are accepted ("0330" is 330 g); decimals, signs and spaces around digits are not
 * (the text is trimmed first).
 */
export function validateJarSize(text: string, existing: number[]): JarSizeCheck {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return { grams: undefined, error: 'Enter the size as a whole number of grams.' };
  const grams = Number(trimmed);
  if (grams <= 0) return { grams: undefined, error: 'The size must be more than 0 g.' };
  if (existing.includes(grams)) return { grams: undefined, error: `You already have ${grams} g.` };
  return { grams, error: undefined };
}
