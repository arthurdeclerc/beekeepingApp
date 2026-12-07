import { parseJarrableHarvest, parseJarring } from './jarringService';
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

// Story_020: rows from honey_inventory (lines and sources as JSON).
const inventoryRow = {
  id: 'j1',
  owner_id: 'o1',
  owner_name: 'Demo',
  jarring_date: '2026-08-01',
  honey_type: 'summer',
  harvest_year: 2026,
  lines: [{ grams: 500, count: 30 }],
  sources: [
    { harvest_id: 'h1', lot_number: '2026-01', hive_name: 'Hive A', hive_deleted: false, apiary_id: 'a1', apiary_name: 'Garden', kg_used: 15, kg_left: 3 },
    { harvest_id: 'h2', lot_number: '2026-02', hive_name: 'Hive B', hive_deleted: true, apiary_id: null, apiary_name: 'Old field', kg_used: 2.5, kg_left: 0 },
  ],
  removals: [
    { id: 'r1', grams: 500, count: 1, reason: 'sold', removed_by_name: 'Demo', removed_at: '2026-12-07T10:00:00+00:00' },
  ],
  can_edit: true,
};

describe('parseJarring', () => {
  it('parses a jarring with its lines and sources; a deleted apiary has no id', () => {
    expect(parseJarring(inventoryRow)).toEqual({
      id: 'j1',
      ownerId: 'o1',
      ownerName: 'Demo',
      jarringDate: '2026-08-01',
      honeyType: 'summer',
      harvestYear: 2026,
      lines: [{ grams: 500, count: 30 }],
      sources: [
        { harvestId: 'h1', lotNumber: '2026-01', hiveName: 'Hive A', hiveDeleted: false, apiaryId: 'a1', apiaryName: 'Garden', kgUsed: 15, kgLeft: 3 },
        { harvestId: 'h2', lotNumber: '2026-02', hiveName: 'Hive B', hiveDeleted: true, apiaryId: undefined, apiaryName: 'Old field', kgUsed: 2.5, kgLeft: 0 },
      ],
      removals: [{ id: 'r1', grams: 500, count: 1, reason: 'sold', removedByName: 'Demo', removedAt: '2026-12-07T10:00:00+00:00' }],
      canEdit: true,
    });
  });

  it.each([
    ['lines that are not a list', { ...inventoryRow, lines: null }],
    ['a line without count', { ...inventoryRow, lines: [{ grams: 500 }] }],
    ['a source with kg as text', { ...inventoryRow, sources: [{ ...inventoryRow.sources[0], kg_used: '15' }] }],
    ['an unknown honey type', { ...inventoryRow, honey_type: 'acacia' }],
    ['removals that are not a list', { ...inventoryRow, removals: null }],
    ['a removal with an unknown reason', { ...inventoryRow, removals: [{ ...inventoryRow.removals[0], reason: 'lost' }] }],
    ['a removal without a name', { ...inventoryRow, removals: [{ ...inventoryRow.removals[0], removed_by_name: null }] }],
    ['no can_edit', { ...inventoryRow, can_edit: null }],
    ['a source without harvest id', { ...inventoryRow, sources: [{ ...inventoryRow.sources[0], harvest_id: null }] }],
  ])('rejects %s', (_label, value) => {
    expect(() => parseJarring(value)).toThrow(ServiceError);
  });
});
