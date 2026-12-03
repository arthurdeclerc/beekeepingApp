import { addDays, parseFollowUpDays, suggestFollowUp, validateFollowUpDays } from './reminderSuggestion';

// Story_014: follow-up suggestion after logging.
describe('addDays', () => {
  it('crosses month, year and leap-day boundaries', () => {
    expect(addDays('2026-11-25', 7)).toBe('2026-12-02');
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
    expect(addDays('2028-02-25', 9)).toBe('2028-03-05');
    expect(addDays('2027-02-25', 9)).toBe('2027-03-06');
  });
});

describe('suggestFollowUp', () => {
  it('uses 14 / 7 / 9 days with a title per type (AC1)', () => {
    expect(suggestFollowUp('varroa_treatment', '2026-12-01')).toEqual({
      title: 'Check varroa after treatment',
      dueDate: '2026-12-15',
    });
    expect(suggestFollowUp('feeding', '2026-12-01')?.dueDate).toBe('2026-12-08');
    expect(suggestFollowUp('inspection', '2026-12-01')?.dueDate).toBe('2026-12-10');
  });

  it('suggests nothing after a note or a super change (AC4)', () => {
    expect(suggestFollowUp('note', '2026-12-01')).toBeUndefined();
    expect(suggestFollowUp('super_change', '2026-12-01')).toBeUndefined();
  });
});

// Story_015: the user's own follow-up days.
describe('suggestFollowUp with user defaults', () => {
  it('uses the user days instead of 14/7/9 (AC1)', () => {
    const defaults = { varroa_treatment: 14, feeding: 10, inspection: 9 };
    expect(suggestFollowUp('feeding', '2026-12-01', defaults)?.dueDate).toBe('2026-12-11');
    expect(suggestFollowUp('note', '2026-12-01', defaults)).toBeUndefined();
  });
});

describe('parseFollowUpDays', () => {
  it('accepts 1 and 365, rejects 0, 366 and non-whole numbers (AC2)', () => {
    expect(parseFollowUpDays('1')).toBe(1);
    expect(parseFollowUpDays(' 365 ')).toBe(365);
    expect(parseFollowUpDays('0')).toBeUndefined();
    expect(parseFollowUpDays('366')).toBeUndefined();
    expect(parseFollowUpDays('7.5')).toBeUndefined();
    expect(parseFollowUpDays('')).toBeUndefined();
  });
});

describe('validateFollowUpDays', () => {
  it('returns the days only when all three are valid', () => {
    expect(validateFollowUpDays({ varroa_treatment: '14', feeding: '10', inspection: '9' }).defaults).toEqual({
      varroa_treatment: 14,
      feeding: 10,
      inspection: 9,
    });
    const result = validateFollowUpDays({ varroa_treatment: '14', feeding: '0', inspection: '366' });
    expect(result.defaults).toBeUndefined();
    expect(Object.keys(result.errors)).toEqual(['feeding', 'inspection']);
  });
});
