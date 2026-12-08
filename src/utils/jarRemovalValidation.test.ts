import { REMOVAL_REASONS, REMOVAL_REASON_LABELS, removalLimits, validateJarRemovalForm } from './jarRemovalValidation';

// Story_022: the remove-jars form of a jarring with 29 × 500 g and 0 × 250 g left.
const left = [
  { grams: 250, left: 0 },
  { grams: 500, left: 29 },
];

describe('validateJarRemovalForm', () => {
  it('accepts 1 jar sold (AC1)', () => {
    expect(validateJarRemovalForm('j1', { grams: 500, countText: ' 1 ', reason: 'sold' }, left)).toEqual({
      errors: {},
      input: { jarringId: 'j1', grams: 500, count: 1, reason: 'sold' },
    });
  });

  it('accepts exactly the jars left', () => {
    expect(validateJarRemovalForm('j1', { grams: 500, countText: '29', reason: 'gift' }, left).input?.count).toBe(29);
  });

  it('rejects more jars than this jarring has left of that size (AC2)', () => {
    const result = validateJarRemovalForm('j1', { grams: 500, countText: '30', reason: 'sold' }, left);
    expect(result.input).toBeUndefined();
    expect(result.errors.count).toBe('Only 29 jars of 500 g left.');
  });

  it.each([
    ['no size', { grams: undefined, countText: '1', reason: 'sold' as const }, 'grams'],
    ['a size with no jars left', { grams: 250, countText: '1', reason: 'sold' as const }, 'grams'],
    ['0 jars', { grams: 500, countText: '0', reason: 'sold' as const }, 'count'],
    ['a decimal count', { grams: 500, countText: '1.5', reason: 'sold' as const }, 'count'],
    ['an empty count', { grams: 500, countText: '', reason: 'sold' as const }, 'count'],
    ['no reason', { grams: 500, countText: '1', reason: undefined }, 'reason'],
  ])('rejects %s', (_label, form, field) => {
    const result = validateJarRemovalForm('j1', form, left);
    expect(result.input).toBeUndefined();
    expect(Object.keys(result.errors)).toContain(field);
  });

  it('has a label for every reason', () => {
    expect(REMOVAL_REASONS.map((reason) => REMOVAL_REASON_LABELS[reason])).toEqual(['Sold', 'Gift', 'Own use', 'Broken']);
  });
});

// Story_026: the limits of a new and a changed removal (30 x 500 g and 10 x 250 g; 3 + 2 of 500 g
// and all 250 g removed).
describe('removalLimits', () => {
  const removal = (id: string, grams: number, count: number) => ({
    id,
    grams,
    count,
    reason: 'sold' as const,
    removedByName: 'Demo',
    removedAt: '2026-12-08T10:00:00Z',
  });
  const jarring = {
    id: 'j1',
    ownerId: 'o1',
    ownerName: 'Demo',
    jarringDate: '2026-08-01',
    honeyType: 'summer' as const,
    harvestYear: 2026,
    lines: [{ grams: 250, count: 10 }, { grams: 500, count: 30 }],
    sources: [],
    removals: [removal('r1', 500, 3), removal('r2', 500, 2), removal('r3', 250, 10)],
    canEdit: true,
  };

  it('offers the sizes with jars left for a new removal', () => {
    expect(removalLimits(jarring, undefined)).toEqual([{ grams: 500, filled: 30, left: 25 }]);
  });

  it('offers only its own size with the jars left plus its own count when changing it (AC2)', () => {
    expect(removalLimits(jarring, jarring.removals[0])).toEqual([{ grams: 500, filled: 30, left: 28 }]);
    expect(removalLimits(jarring, jarring.removals[2])).toEqual([{ grams: 250, filled: 10, left: 10 }]);
  });
});
