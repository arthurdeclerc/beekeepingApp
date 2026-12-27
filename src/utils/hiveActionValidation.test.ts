import {
  emptyActionForm,
  isValidIsoDate,
  parseFeedAmount,
  parseSuperCount,
  toActionForm,
  localIsoDate,
  todayIsoDate,
  validateActionForm,
} from './hiveActionValidation';
import type { ActionForm } from './hiveActionValidation';

// Story_008 / Story_009: the log form.
const form: ActionForm = {
  type: 'note',
  actionDate: '2026-11-30',
  note: 'Fed the bees',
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

// Story_040. The tests run in the Brussels time zone (jest.globalSetup.js).
describe('localIsoDate', () => {
  it('gives the Belgian date just after midnight, in winter (UTC+1) and in summer (UTC+2)', () => {
    expect(localIsoDate('2026-12-21T23:30:00.283174+00:00')).toBe('2026-12-22');
    expect(localIsoDate('2026-07-14T22:30:00.283174+00:00')).toBe('2026-07-15');
  });

  it('keeps the date just before midnight', () => {
    expect(localIsoDate('2026-12-21T22:59:00+00:00')).toBe('2026-12-21');
    expect(localIsoDate('2026-07-14T21:59:00+00:00')).toBe('2026-07-14');
  });
});

describe('todayIsoDate', () => {
  it('formats the local date with leading zeros', () => {
    expect(todayIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('isValidIsoDate', () => {
  it('accepts real dates and rejects impossible ones', () => {
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('30-11-2026')).toBe(false);
  });
});

describe('parseFeedAmount', () => {
  it('accepts 0 < amount <= 100 with up to 2 decimals', () => {
    expect(parseFeedAmount('2')).toBe(2);
    expect(parseFeedAmount('2,5')).toBe(2.5);
    expect(parseFeedAmount('0.01')).toBe(0.01);
    expect(parseFeedAmount('100')).toBe(100);
  });

  it('rejects 0, more than 100, 3 decimals and text', () => {
    expect(parseFeedAmount('0')).toBeUndefined();
    expect(parseFeedAmount('100.01')).toBeUndefined();
    expect(parseFeedAmount('1.234')).toBeUndefined();
    expect(parseFeedAmount('-1')).toBeUndefined();
    expect(parseFeedAmount('two')).toBeUndefined();
  });
});

describe('parseSuperCount', () => {
  it('accepts whole numbers 1 to 5 only', () => {
    expect(parseSuperCount('1')).toBe(1);
    expect(parseSuperCount('5')).toBe(5);
    expect(parseSuperCount('0')).toBeUndefined();
    expect(parseSuperCount('6')).toBeUndefined();
    expect(parseSuperCount('1.5')).toBeUndefined();
  });
});

describe('validateActionForm', () => {
  it('builds a note and requires its text', () => {
    expect(validateActionForm(form).input).toEqual({ type: 'note', actionDate: '2026-11-30', note: 'Fed the bees' });
    expect(validateActionForm({ ...form, note: ' ' }).errors.note).toBeDefined();
  });

  it('makes the note optional for other types', () => {
    const result = validateActionForm({ ...form, type: 'inspection', note: '', isQueenSeen: true });
    expect(result.errors).toEqual({});
    expect(result.input).toEqual({
      type: 'inspection',
      actionDate: '2026-11-30',
      note: '',
      details: { isQueenSeen: true, isBroodSeen: false, temperament: 'calm' },
    });
  });

  it('requires varroa product and dose (max 100 characters)', () => {
    const missing = validateActionForm({ ...form, type: 'varroa_treatment', product: '', dose: '2 strips' });
    expect(missing.errors.product).toBeDefined();
    expect(missing.input).toBeUndefined();
    expect(validateActionForm({ ...form, type: 'varroa_treatment', product: 'x'.repeat(101), dose: 'd' }).errors.product)
      .toBeDefined();
    expect(validateActionForm({ ...form, type: 'varroa_treatment', product: 'Apivar', dose: '2 strips' }).input).toEqual({
      type: 'varroa_treatment',
      actionDate: '2026-11-30',
      note: 'Fed the bees',
      details: { product: 'Apivar', dose: '2 strips' },
    });
  });

  it('checks the feeding amount', () => {
    expect(validateActionForm({ ...form, type: 'feeding', amountText: '0' }).errors.amount).toBeDefined();
    expect(validateActionForm({ ...form, type: 'feeding', amountText: '2' }).input).toMatchObject({
      type: 'feeding',
      details: { feedType: 'sugar_syrup', amount: 2, unit: 'l' },
    });
  });

  it('checks the super count boundaries', () => {
    expect(validateActionForm({ ...form, type: 'super_change', countText: '0' }).errors.count).toBeDefined();
    expect(validateActionForm({ ...form, type: 'super_change', countText: '6' }).errors.count).toBeDefined();
    expect(validateActionForm({ ...form, type: 'super_change', countText: '5' }).input).toMatchObject({
      details: { direction: 'added', count: 5 },
    });
  });

  it('ignores fields of other types', () => {
    // amountText is empty, but that only matters for feeding
    expect(validateActionForm({ ...form, type: 'note' }).errors).toEqual({});
  });

  it('requires a valid date', () => {
    expect(validateActionForm({ ...form, actionDate: '2026-02-30' }).errors.actionDate).toBeDefined();
  });
});

// Story_010: editing fills the form with the entry, and saving it again gives the same input.
describe('toActionForm', () => {
  const base = { id: 'a', actionDate: '2026-11-20', note: 'Spring', authorName: 'A', createdAt: '', canManage: true };

  it('round-trips every type through the form', () => {
    const inputs = [
      { type: 'note' as const },
      { type: 'varroa_treatment' as const, details: { product: 'Apivar', dose: '2 strips' } },
      { type: 'feeding' as const, details: { feedType: 'fondant' as const, amount: 2.5, unit: 'kg' as const } },
      { type: 'super_change' as const, details: { direction: 'removed' as const, count: 3 } },
      { type: 'inspection' as const, details: { isQueenSeen: true, isBroodSeen: true, temperament: 'nervous' as const } },
    ];
    inputs.forEach((details) => {
      const result = validateActionForm(toActionForm({ ...base, ...details }));
      expect(result.errors).toEqual({});
      expect(result.input).toEqual({ actionDate: '2026-11-20', note: 'Spring', ...details });
    });
  });

  it('starts a blank form as a note on the given date', () => {
    expect(emptyActionForm('2026-11-30')).toMatchObject({ type: 'note', actionDate: '2026-11-30', note: '' });
  });
});
