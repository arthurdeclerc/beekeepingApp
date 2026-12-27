import { jarsLeft, jarsText } from './honeyInventory';
import type { JarRemoval, JarRemovalInput, Jarring, RemovalReason } from '../types/Jarring';

// Story_022: the fixed reasons, in the order the form shows them.
export const REMOVAL_REASONS: readonly RemovalReason[] = ['sold', 'gift', 'own_use', 'broken'];

export const REMOVAL_REASON_LABELS: Record<RemovalReason, string> = {
  sold: 'Sold',
  gift: 'Gift',
  own_use: 'Own use',
  broken: 'Broken',
};

/** The remove-jars form; the count stays text until it is validated. */
export interface JarRemovalForm {
  grams: number | undefined;
  countText: string;
  reason: RemovalReason | undefined;
}

export interface JarRemovalFormErrors {
  grams?: string;
  count?: string;
  reason?: string;
}

/**
 * Checks the remove-jars form of one jarring (Story_022):
 * - a jar size of this jarring that still has jars;
 * - a whole number of jars, at least 1, at most the jars of that size left (INV-STOCK-001, AC2);
 * - a reason.
 * `left` comes from jarsLeft. Returns the errors, and the input only when there are none.
 * remove_jars checks it all again under a lock.
 */
export function validateJarRemovalForm(
  jarringId: string,
  form: JarRemovalForm,
  left: { grams: number; left: number }[],
): { errors: JarRemovalFormErrors; input: JarRemovalInput | undefined } {
  const errors: JarRemovalFormErrors = {};
  const size = left.find((line) => line.grams === form.grams && line.left > 0);
  if (size === undefined) errors.grams = 'Choose a jar size.';

  const trimmed = form.countText.trim();
  const count = /^\d+$/.test(trimmed) ? Number(trimmed) : undefined;
  if (count === undefined || count < 1) errors.count = 'Enter a whole number of jars, at least 1.';
  else if (size !== undefined && count > size.left) errors.count = `Only ${jarsText(size.left)} of ${size.grams} g left.`;

  if (form.reason === undefined) errors.reason = 'Choose a reason.';

  if (size === undefined || count === undefined || errors.count !== undefined || form.reason === undefined) {
    return { errors, input: undefined };
  }
  return { errors, input: { jarringId, grams: size.grams, count, reason: form.reason } };
}

/**
 * The jar sizes the remove-jars form offers, with the most jars it may take of each:
 * - a new removal (Story_022): every size that still has jars left;
 * - a changed removal (Story_026): only its own size, with the jars left plus its own count
 *   (INV-STOCK-001), so it can grow into what is left or shrink.
 */
export function removalLimits(jarring: Jarring, removal: JarRemoval | undefined): { grams: number; left: number }[] {
  const sizes = jarsLeft(jarring);
  if (removal === undefined) return sizes.filter((size) => size.left > 0);
  return sizes.filter((size) => size.grams === removal.grams).map((size) => ({ ...size, left: size.left + removal.count }));
}
