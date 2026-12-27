import type {
  FeedType,
  FeedUnit,
  HiveAction,
  HiveActionInput,
  HiveActionType,
  SuperDirection,
  Temperament,
} from '../types/HiveAction';

export const MAX_NOTE_LENGTH = 2000;
// Story_009 limits (agreed 2026-11-30); the database checks the same values (migration 007).
export const MAX_DETAIL_TEXT_LENGTH = 100;
export const MAX_FEED_AMOUNT = 100;
export const MIN_SUPER_COUNT = 1;
export const MAX_SUPER_COUNT = 5;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// A positive number with at most 2 decimals; a comma is accepted as decimal separator.
const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;

/** Today's date as YYYY-MM-DD in the device's time zone: the default action date (Story_008). */
export function todayIsoDate(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * The date (YYYY-MM-DD) of a server timestamp on the device's clock (Story_040). The server sends UTC,
 * where the date is still yesterday just after midnight in Belgium. Not for dates the user picked:
 * those are calendar dates without a time zone.
 */
export function localIsoDate(timestamp: string): string {
  return todayIsoDate(new Date(timestamp));
}

/** True for a real calendar date written as YYYY-MM-DD (rejects e.g. 2026-02-30). */
export function isValidIsoDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Everything the log form holds; number fields stay text until they are validated. */
export interface ActionForm {
  type: HiveActionType;
  actionDate: string;
  note: string;
  product: string;
  dose: string;
  feedType: FeedType;
  amountText: string;
  unit: FeedUnit;
  direction: SuperDirection;
  countText: string;
  isQueenSeen: boolean;
  isBroodSeen: boolean;
  temperament: Temperament;
}

/** A blank log form on the given date: a note, with sensible defaults for the other types. */
export function emptyActionForm(actionDate: string): ActionForm {
  return {
    type: 'note',
    actionDate,
    note: '',
    product: '',
    dose: '',
    feedType: 'sugar_syrup',
    amountText: '',
    unit: 'l',
    direction: 'added',
    countText: '1',
    isQueenSeen: false,
    isBroodSeen: false,
    temperament: 'calm',
  };
}

/** The form filled in with an existing entry, for editing it (Story_010). */
export function toActionForm(action: HiveAction): ActionForm {
  const form = { ...emptyActionForm(action.actionDate), type: action.type, note: action.note };
  switch (action.type) {
    case 'note':
      return form;
    case 'varroa_treatment':
      return { ...form, product: action.details.product, dose: action.details.dose };
    case 'feeding':
      return {
        ...form,
        feedType: action.details.feedType,
        amountText: String(action.details.amount),
        unit: action.details.unit,
      };
    case 'super_change':
      return { ...form, direction: action.details.direction, countText: String(action.details.count) };
    case 'inspection':
      return {
        ...form,
        isQueenSeen: action.details.isQueenSeen,
        isBroodSeen: action.details.isBroodSeen,
        temperament: action.details.temperament,
      };
  }
}

export type ActionFormErrors = Partial<Record<'actionDate' | 'note' | 'product' | 'dose' | 'amount' | 'count', string>>;

export interface ActionFormResult {
  errors: ActionFormErrors;
  // Only set when there are no errors.
  input: HiveActionInput | undefined;
}

function checkText(value: string, label: string): string | undefined {
  const length = value.trim().length;
  if (length === 0) return `Enter the ${label}.`;
  if (length > MAX_DETAIL_TEXT_LENGTH) return `Keep the ${label} under ${MAX_DETAIL_TEXT_LENGTH} characters.`;
  return undefined;
}

/** Feed amount: > 0, at most 100, at most 2 decimals (OQ-017). Returns the number or undefined. */
export function parseFeedAmount(text: string): number | undefined {
  const trimmed = text.trim();
  if (!AMOUNT_PATTERN.test(trimmed)) return undefined;
  const amount = Number(trimmed.replace(',', '.'));
  return amount > 0 && amount <= MAX_FEED_AMOUNT ? amount : undefined;
}

/** Number of supers: a whole number from 1 to 5 (OQ-017). Returns the number or undefined. */
export function parseSuperCount(text: string): number | undefined {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const count = Number(trimmed);
  return count >= MIN_SUPER_COUNT && count <= MAX_SUPER_COUNT ? count : undefined;
}

/**
 * Checks the log form for the chosen type and builds the input to save (Story_008, Story_009).
 * Common rules: a real date; the note is required for a note and optional (max 2000) otherwise.
 * Type rules (OQ-017): varroa product and dose 1-100 characters; feeding amount 0 < x <= 100 with
 * 2 decimals; super count 1-5; inspection needs no typed input (yes/no and a list choice).
 * The database repeats these checks. Returns the field errors, and the input only when valid.
 */
export function validateActionForm(form: ActionForm): ActionFormResult {
  const errors: ActionFormErrors = {};
  if (!isValidIsoDate(form.actionDate)) errors.actionDate = 'Enter a date as YYYY-MM-DD.';

  const noteLength = form.note.trim().length;
  if (form.type === 'note' && noteLength === 0) errors.note = 'Write a note.';
  else if (noteLength > MAX_NOTE_LENGTH) errors.note = `Keep the note under ${MAX_NOTE_LENGTH} characters.`;

  const amount = parseFeedAmount(form.amountText);
  const count = parseSuperCount(form.countText);
  if (form.type === 'varroa_treatment') {
    const productError = checkText(form.product, 'product');
    const doseError = checkText(form.dose, 'dose');
    if (productError !== undefined) errors.product = productError;
    if (doseError !== undefined) errors.dose = doseError;
  }
  if (form.type === 'feeding' && amount === undefined) {
    errors.amount = `Enter an amount above 0 and up to ${MAX_FEED_AMOUNT} (2 decimals).`;
  }
  if (form.type === 'super_change' && count === undefined) {
    errors.count = `Enter a whole number from ${MIN_SUPER_COUNT} to ${MAX_SUPER_COUNT}.`;
  }

  if (Object.keys(errors).length > 0) return { errors, input: undefined };

  const common = { actionDate: form.actionDate, note: form.note.trim() };
  switch (form.type) {
    case 'note':
      return { errors, input: { ...common, type: 'note' } };
    case 'varroa_treatment':
      return {
        errors,
        input: { ...common, type: 'varroa_treatment', details: { product: form.product.trim(), dose: form.dose.trim() } },
      };
    case 'feeding':
      return {
        errors,
        // amount is defined here: an undefined amount was reported as an error above.
        input: { ...common, type: 'feeding', details: { feedType: form.feedType, amount: amount ?? 0, unit: form.unit } },
      };
    case 'super_change':
      return {
        errors,
        input: { ...common, type: 'super_change', details: { direction: form.direction, count: count ?? 0 } },
      };
    case 'inspection':
      return {
        errors,
        input: {
          ...common,
          type: 'inspection',
          details: { isQueenSeen: form.isQueenSeen, isBroodSeen: form.isBroodSeen, temperament: form.temperament },
        },
      };
  }
}
