import { parseJarrableHarvest } from './jarringService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_019: rows from jarrable_harvests.
const row = {
  id: 'h1',
  lot_number: '2026-01',
  honey_type: 'summer',
  harvest_year: 2026,
  harvest_date: '2026-07-01',
  kg: 18,
  remaining_kg: 3,
  hive_name: 'Hive 1',
  apiary_name: 'Garden',
  owner_id: 'o1',
  owner_name: 'Demo',
};

describe('parseJarrableHarvest', () => {
  it('parses a harvest with its remaining kg', () => {
    expect(parseJarrableHarvest(row)).toEqual({
      id: 'h1',
      lotNumber: '2026-01',
      honeyType: 'summer',
      harvestYear: 2026,
      harvestDate: '2026-07-01',
      kg: 18,
      remainingKg: 3,
      hiveName: 'Hive 1',
      apiaryName: 'Garden',
      ownerId: 'o1',
      ownerName: 'Demo',
    });
  });

  it.each([
    ['not an object', null],
    ['an unknown honey type', { ...row, honey_type: 'acacia' }],
    ['remaining kg as text', { ...row, remaining_kg: '3' }],
    ['no owner name', { ...row, owner_name: null }],
  ])('rejects %s', (_label, value) => {
    expect(() => parseJarrableHarvest(value)).toThrow(ServiceError);
  });
});
