import { isValidLotNumber, mergeHiveLog, validateHarvestForm } from './honeyHarvestValidation';
import type { HiveAction } from '../types/HiveAction';
import type { HoneyHarvest } from '../types/HoneyHarvest';

// Story_017: harvest form, lot number format and the merged hive log.
const form = { harvestDate: '2026-06-01', kgText: '18', honeyType: 'summer' as const, lotNumber: '2026-01' };

describe('isValidLotNumber', () => {
  it('accepts YYYY-NN and longer numbers in the harvest year', () => {
    expect(isValidLotNumber('2026-01', '2026-06-01')).toBe(true);
    expect(isValidLotNumber('2026-99', '2026-06-01')).toBe(true);
    expect(isValidLotNumber('2026-100', '2026-06-01')).toBe(true);
  });

  it('rejects another year, one digit and free text', () => {
    expect(isValidLotNumber('2027-01', '2026-06-01')).toBe(false);
    expect(isValidLotNumber('2026-1', '2026-06-01')).toBe(false);
    expect(isValidLotNumber('lot 1', '2026-06-01')).toBe(false);
  });
});

describe('validateHarvestForm', () => {
  it('builds the input; a new harvest sends no lot number', () => {
    expect(validateHarvestForm(form, false).input).toEqual({
      harvestDate: '2026-06-01',
      kg: 18,
      honeyType: 'summer',
      lotNumber: undefined,
    });
    expect(validateHarvestForm({ ...form, kgText: '12,5' }, true).input?.lotNumber).toBe('2026-01');
  });

  it('rejects kg 0, negative, above 100 and 3 decimals (AC4)', () => {
    for (const kgText of ['0', '-1', '100.01', '1.234', '']) {
      expect(validateHarvestForm({ ...form, kgText }, false).errors.kg).toBeDefined();
    }
    expect(validateHarvestForm({ ...form, kgText: '100' }, false).input?.kg).toBe(100);
  });

  // Story_019: a harvest with 17 kg in jars.
  it('keeps kg at or above the kg in jars and the year for a jarred harvest', () => {
    const jarred = { kgUsed: 17, year: '2026' };
    expect(validateHarvestForm({ ...form, kgText: '16.99' }, true, jarred).errors.kg).toBe(
      '17 kg of this harvest is already in jars. Enter at least that.',
    );
    expect(validateHarvestForm({ ...form, kgText: '17' }, true, jarred).input?.kg).toBe(17);
    expect(validateHarvestForm({ ...form, harvestDate: '2027-01-01', lotNumber: '2027-01' }, true, jarred).errors.harvestDate)
      .toBe('This harvest is in jars: keep a date in 2026.');
    expect(validateHarvestForm({ ...form, harvestDate: '2026-09-01' }, true, jarred).input).toBeDefined();
  });

  it('checks the lot number only when editing', () => {
    expect(validateHarvestForm({ ...form, lotNumber: '2027-01' }, false).input).toBeDefined();
    expect(validateHarvestForm({ ...form, lotNumber: '2027-01' }, true).errors.lotNumber).toBeDefined();
  });

  // Story_038: a longer number would block the automatic numbering.
  it('accepts 2 to 5 digits after the year', () => {
    for (const lotNumber of ['2026-01', '2026-120', '2026-99999']) {
      expect(validateHarvestForm({ ...form, lotNumber }, true).input?.lotNumber).toBe(lotNumber);
    }
    for (const lotNumber of ['2026-1', '2026-100000']) {
      expect(validateHarvestForm({ ...form, lotNumber }, true).errors.lotNumber).toBeDefined();
    }
  });
});

describe('mergeHiveLog', () => {
  const action = (id: string, actionDate: string, createdAt: string): HiveAction => ({
    type: 'note', id, actionDate, note: id, authorName: 'Demo', createdAt, canManage: true,
  });
  const harvest = (id: string, harvestDate: string, createdAt: string): HoneyHarvest => ({
    type: 'honey_harvest', id, harvestDate, kg: 5, honeyType: 'summer', lotNumber: '2026-01',
    authorName: 'Demo', createdAt, canManage: true, kgUsed: 0, harvestedIn: undefined,
  });

  it('orders actions and harvests by date, newest first, then by creation time', () => {
    const merged = mergeHiveLog(
      [action('note-old', '2026-05-01', '2026-05-01T08:00:00Z'), action('note-same-day', '2026-06-01', '2026-06-01T08:00:00Z')],
      [harvest('harvest', '2026-06-01', '2026-06-01T09:00:00Z'), harvest('harvest-new', '2026-07-01', '2026-07-01T08:00:00Z')],
    );
    expect(merged.map((entry) => entry.id)).toEqual(['harvest-new', 'harvest', 'note-same-day', 'note-old']);
  });
});
