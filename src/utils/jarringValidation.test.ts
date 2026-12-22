import {
  canJarTogether,
  dropGoneHarvests,
  jarringTotals,
  toJarringForm,
  validateJarringEdit,
  validateJarringForm,
} from './jarringValidation';
import type { JarrableHarvest, Jarring } from '../types/Jarring';

// Story_019: the jarring form (INV-HONEY-003/004, OQ-023).
const harvest = (id: string, changes: Partial<JarrableHarvest> = {}): JarrableHarvest => ({
  id,
  lotNumber: `2026-${id}`,
  honeyType: 'summer',
  harvestYear: 2026,
  harvestDate: '2026-07-01',
  kg: 18,
  remainingKg: 18,
  hiveName: 'Hive 1',
  apiaryName: 'Garden',
  ownerId: 'owner',
  ownerName: 'Demo',
  ...changes,
});

const lot1 = harvest('01');
const lot2 = harvest('02', { remainingKg: 5, apiaryName: 'Orchard' });
const harvests = [lot1, lot2];

describe('canJarTogether', () => {
  it('allows the same owner, type and year from different apiaries (AC5)', () => {
    expect(canJarTogether(lot1, lot2)).toBe(true);
  });

  it('refuses another type, year or owner (AC4)', () => {
    expect(canJarTogether(lot1, harvest('03', { honeyType: 'spring' }))).toBe(false);
    expect(canJarTogether(lot1, harvest('03', { harvestYear: 2027 }))).toBe(false);
    expect(canJarTogether(lot1, harvest('03', { ownerId: 'someone else' }))).toBe(false);
  });
});

describe('jarringTotals', () => {
  it('adds up jar weight and kg used in grams, counting invalid fields as 0', () => {
    const totals = jarringTotals({
      jarringDate: '2026-08-01',
      kgTexts: { '01': '14,5', '02': 'abc' },
      countTexts: { '500': '29', '250': '', '1000': 'x' },
    });
    expect(totals).toEqual({ jarGrams: 14500, usedGrams: 14500 });
  });

  it('has no float errors for 2-decimal kg', () => {
    expect(jarringTotals({ jarringDate: '', kgTexts: { a: '0.29', b: '0.58' }, countTexts: {} }).usedGrams).toBe(870);
  });
});

// Story_037: someone else used up a chosen harvest.
describe('dropGoneHarvests', () => {
  const form = { jarringDate: '2026-08-01', kgTexts: { '01': '10', gone: '5' }, countTexts: { '500': '20' } };

  it('drops only the harvest that is gone and keeps the other kg and the jars (AC2)', () => {
    expect(dropGoneHarvests(form, harvests)).toEqual({ ...form, kgTexts: { '01': '10' } });
  });

  it('drops the jars too when no harvest is left, so the form asks for one (AC3)', () => {
    const left = dropGoneHarvests({ ...form, kgTexts: { gone: '5' } }, harvests);
    expect(left).toEqual({ ...form, kgTexts: {}, countTexts: {} });
    expect(validateJarringForm(left, harvests).errors.form).toBe('Choose at least one harvest.');
  });

  it('returns the same form when every harvest is still there', () => {
    const complete = { ...form, kgTexts: { '01': '10' } };
    expect(dropGoneHarvests(complete, harvests)).toBe(complete);
  });
});

describe('validateJarringForm', () => {
  const form = { jarringDate: '2026-08-01', kgTexts: { '01': '15' }, countTexts: { '500': '30', '250': '' } };

  it('builds the input for 30 x 500 g from 15 kg (AC1)', () => {
    expect(validateJarringForm(form, harvests).input).toEqual({
      jarringDate: '2026-08-01',
      sources: [{ harvestId: '01', kg: 15 }],
      lines: [{ grams: 500, count: 30 }],
    });
  });

  it('uses two harvests from different apiaries (AC5)', () => {
    const input = validateJarringForm({ ...form, kgTexts: { '01': '10', '02': '5' } }, harvests).input;
    expect(input?.sources).toEqual([{ harvestId: '01', kg: 10 }, { harvestId: '02', kg: 5 }]);
  });

  it('rejects more kg than remaining (AC2), but allows exactly the remaining kg', () => {
    const over = validateJarringForm({ ...form, kgTexts: { '02': '5.01' }, countTexts: { '500': '1' } }, harvests);
    expect(over.errors.kg['02']).toBe('Only 5 kg left in this harvest.');
    expect(over.input).toBeUndefined();
    expect(validateJarringForm({ ...form, kgTexts: { '02': '5' }, countTexts: { '500': '10' } }, harvests).input).toBeDefined();
  });

  it('rejects jars heavier than the kg used, allows lighter ones (AC3)', () => {
    expect(validateJarringForm({ ...form, countTexts: { '500': '31' } }, harvests).errors.form).toBe(
      'The jars hold 15.5 kg, more than the 15 kg of honey used.',
    );
    expect(validateJarringForm({ ...form, countTexts: { '500': '29' } }, harvests).input?.lines).toEqual([
      { grams: 500, count: 29 },
    ]);
  });

  it('rejects mixing types or years (AC4)', () => {
    const spring = harvest('03', { honeyType: 'spring' });
    const result = validateJarringForm({ ...form, kgTexts: { '01': '1', '03': '1' }, countTexts: { '500': '2' } }, [lot1, spring]);
    expect(result.errors.form).toBe('Only harvests of the same owner, honey type and year can be jarred together.');
  });

  it('asks for a harvest, jars and valid numbers', () => {
    expect(validateJarringForm({ ...form, kgTexts: {} }, harvests).errors.form).toBe('Choose at least one harvest.');
    expect(validateJarringForm({ ...form, countTexts: { '500': '' } }, harvests).errors.form).toBe(
      'Enter how many jars you filled.',
    );
    expect(validateJarringForm({ ...form, kgTexts: { '01': '0' } }, harvests).errors.kg['01']).toBeDefined();
    expect(validateJarringForm({ ...form, countTexts: { '500': '2.5' } }, harvests).errors.count['500']).toBeDefined();
    expect(validateJarringForm({ ...form, jarringDate: '2026-02-30' }, harvests).errors.jarringDate).toBeDefined();
  });

  it('reports a chosen harvest that is no longer in the list', () => {
    expect(validateJarringForm({ ...form, kgTexts: { gone: '1' } }, harvests).errors.form).toBe(
      'A chosen harvest is no longer available. Choose again.',
    );
  });
});

// Story_025: editing lot 2026-01 (18 kg): this jarring used 15 kg for 30 x 500 g, 3 kg are left,
// and 2 jars of 500 g were removed.
const saved: Jarring = {
  id: 'j1',
  ownerId: 'o1',
  ownerName: 'Demo',
  jarringDate: '2026-08-01',
  honeyType: 'summer',
  harvestYear: 2026,
  lines: [{ grams: 500, count: 30 }],
  sources: [
    { harvestId: 'h1', lotNumber: '2026-01', hiveName: 'Hive 1', hiveDeleted: false, apiaryId: 'a1', apiaryName: 'Garden', kgUsed: 15, kgLeft: 3 },
  ],
  removals: [{ id: 'r1', grams: 500, count: 2, reason: 'sold', removedByName: 'Demo', removedAt: '2026-12-07T10:00:00Z' }],
  canEdit: true,
};

describe('toJarringForm', () => {
  it('fills the form with the date, kg per harvest and jars per size', () => {
    expect(toJarringForm(saved)).toEqual({ jarringDate: '2026-08-01', kgTexts: { h1: '15' }, countTexts: { '500': '30' } });
  });
});

describe('validateJarringEdit', () => {
  const edit = (kg: string, count500: string, extra: Record<string, string> = {}) =>
    validateJarringEdit({ jarringDate: '2026-08-02', kgTexts: { h1: kg }, countTexts: { '500': count500, ...extra } }, saved);

  it('accepts 28 jars from 14 kg (AC1, AC2)', () => {
    expect(edit('14', '28').input).toEqual({
      jarringDate: '2026-08-02',
      sources: [{ harvestId: 'h1', kg: 14 }],
      lines: [{ grams: 500, count: 28 }],
    });
  });

  it('allows the kg left plus what this jarring used, not more (AC2)', () => {
    expect(edit('18', '30').input).toBeDefined();
    expect(edit('18.01', '30').errors.kg.h1).toBe('Only 18 kg left in this harvest.');
  });

  it('rejects jars weighing more than the kg used (AC2)', () => {
    expect(edit('14', '30').errors.form).toBe('The jars hold 15 kg, more than the 14 kg of honey used.');
  });

  it('rejects fewer jars of a size than were removed, also when the size is emptied (AC4)', () => {
    expect(edit('15', '1').errors.count['500']).toBe('2 jars of this size were removed already; undo those first.');
    expect(edit('15', '', { '250': '4' }).input).toBeUndefined();
    expect(edit('15', '2').input).toBeDefined();
  });
});
