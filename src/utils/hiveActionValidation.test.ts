import { isValidIsoDate, todayIsoDate, validateNote } from './hiveActionValidation';

// Story_008: the note form.
describe('todayIsoDate', () => {
  it('formats the local date with leading zeros', () => {
    expect(todayIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('isValidIsoDate', () => {
  it('accepts real dates', () => {
    expect(isValidIsoDate('2026-11-30')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
  });

  it('rejects impossible or badly written dates', () => {
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('30-11-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });
});

describe('validateNote', () => {
  it('accepts a dated note', () => {
    expect(validateNote({ actionDate: '2026-11-30', note: 'Fed the bees' })).toEqual({});
  });

  it('requires note text', () => {
    expect(validateNote({ actionDate: '2026-11-30', note: '   ' }).note).toBeDefined();
  });

  it('limits the note to 2000 characters', () => {
    expect(validateNote({ actionDate: '2026-11-30', note: 'x'.repeat(2000) }).note).toBeUndefined();
    expect(validateNote({ actionDate: '2026-11-30', note: 'x'.repeat(2001) }).note).toBeDefined();
  });

  it('requires a valid date', () => {
    expect(validateNote({ actionDate: '2026-02-30', note: 'x' }).actionDate).toBeDefined();
  });
});
