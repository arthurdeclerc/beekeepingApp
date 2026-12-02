import { addDays, suggestFollowUp } from './reminderSuggestion';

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
