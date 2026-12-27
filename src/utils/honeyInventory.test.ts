import { apiaryFilterOptions, filterByApiary, isMixed, jarsLeft, jarsText, stockByOwner } from './honeyInventory';
import type { JarRemoval, Jarring, JarringSource } from '../types/Jarring';

// Story_020: totals, filter and the mixed label.
const source = (lotNumber: string, apiaryId: string | undefined, apiaryName: string): JarringSource => ({
  harvestId: `h-${lotNumber}`,
  lotNumber,
  hiveName: 'Hive 1',
  hiveDeleted: false,
  apiaryId,
  apiaryName,
  kgUsed: 1,
  kgLeft: 0,
});

const jarring = (id: string, changes: Partial<Jarring>): Jarring => ({
  id,
  ownerId: 'me',
  ownerName: 'Demo',
  jarringDate: '2026-08-01',
  honeyType: 'summer',
  harvestYear: 2026,
  lines: [],
  sources: [source('2026-01', 'garden', 'Garden')],
  removals: [],
  canEdit: true,
  ...changes,
});

// Story_039
it('counts jars in words: only one is singular', () => {
  expect([0, 1, 2].map(jarsText)).toEqual(['0 jars', '1 jar', '2 jars']);
});

const removal = (grams: number, count: number): JarRemoval => ({
  id: `r-${grams}-${count}`,
  grams,
  count,
  reason: 'sold',
  removedByName: 'Demo',
  removedAt: '2026-12-07T10:00:00Z',
});

const single = jarring('j1', { lines: [{ grams: 500, count: 30 }] });
const mixed = jarring('j2', {
  lines: [{ grams: 250, count: 18 }, { grams: 500, count: 2 }],
  sources: [source('2026-01', 'garden', 'Garden'), source('2026-03', 'orchard', 'Orchard')],
});
const spring = jarring('j3', {
  honeyType: 'spring',
  lines: [{ grams: 500, count: 4 }],
  sources: [source('2026-02', undefined, 'Old field')],
});
const theirs = jarring('j4', {
  ownerId: 'other',
  ownerName: 'Ann',
  harvestYear: 2025,
  lines: [{ grams: 1000, count: 3 }],
  sources: [source('2025-01', 'orchard', 'Orchard')],
});
const all = [single, mixed, spring, theirs];

describe('isMixed', () => {
  it('is true only when the honey came from more than one apiary (OQ-024)', () => {
    expect(isMixed(single)).toBe(false);
    expect(isMixed(mixed)).toBe(true);
    expect(isMixed(jarring('j5', { sources: [source('a', 'garden', 'Garden'), source('b', 'garden', 'Garden')] }))).toBe(false);
  });
});

describe('apiaryFilterOptions', () => {
  it('lists each source apiary once, sorted, with deleted apiaries labelled (BR-STOCK-003)', () => {
    expect(apiaryFilterOptions(all)).toEqual([
      { key: 'garden', label: 'Garden' },
      { key: 'deleted:Old field', label: 'Old field (deleted)' },
      { key: 'orchard', label: 'Orchard' },
    ]);
  });
});

describe('filterByApiary', () => {
  it('keeps the jarrings with a source from the apiary; mixed ones stay whole (AC2)', () => {
    expect(filterByApiary(all, 'orchard').map((j) => j.id)).toEqual(['j2', 'j4']);
    expect(filterByApiary(all, 'deleted:Old field').map((j) => j.id)).toEqual(['j3']);
    expect(filterByApiary(all, undefined)).toBe(all);
  });
});

describe('stockByOwner', () => {
  it('adds up jars per owner, type, year and size, own stock first (AC1)', () => {
    expect(stockByOwner(all, 'me')).toEqual([
      {
        ownerId: 'me',
        ownerName: 'Demo',
        rows: [
          { honeyType: 'spring', harvestYear: 2026, grams: 500, count: 4 },
          { honeyType: 'summer', harvestYear: 2026, grams: 250, count: 18 },
          { honeyType: 'summer', harvestYear: 2026, grams: 500, count: 32 },
        ],
      },
      { ownerId: 'other', ownerName: 'Ann', rows: [{ honeyType: 'summer', harvestYear: 2025, grams: 1000, count: 3 }] },
    ]);
  });

  it('counts a mixed jarring whole under the filtered apiary (OQ-024)', () => {
    expect(stockByOwner(filterByApiary(all, 'orchard'), 'me')[0].rows).toEqual([
      { honeyType: 'summer', harvestYear: 2026, grams: 250, count: 18 },
      { honeyType: 'summer', harvestYear: 2026, grams: 500, count: 2 },
    ]);
  });

  it('puts the newest year first and is empty without jarrings', () => {
    const older = jarring('j6', { harvestYear: 2025, lines: [{ grams: 500, count: 1 }] });
    expect(stockByOwner([older, single], 'me')[0].rows.map((row) => row.harvestYear)).toEqual([2026, 2025]);
    expect(stockByOwner([], 'me')).toEqual([]);
  });
});

// Story_022: removals per jarring.
describe('jarsLeft', () => {
  it('subtracts the removals of each size from its line', () => {
    const sold = jarring('j7', {
      lines: [{ grams: 250, count: 10 }, { grams: 500, count: 30 }],
      removals: [removal(500, 1), removal(500, 3), removal(250, 10)],
    });
    expect(jarsLeft(sold)).toEqual([
      { grams: 250, filled: 10, left: 0 },
      { grams: 500, filled: 30, left: 26 },
    ]);
  });

  it('keeps every jar without removals', () => {
    expect(jarsLeft(single)).toEqual([{ grams: 500, filled: 30, left: 30 }]);
  });
});

describe('stockByOwner with removals', () => {
  it('counts only the jars left: 1 sold of 30 leaves 29 (AC1)', () => {
    const sold = jarring('j1', { lines: [{ grams: 500, count: 30 }], removals: [removal(500, 1)] });
    expect(stockByOwner([sold], 'me')[0].rows).toEqual([{ honeyType: 'summer', harvestYear: 2026, grams: 500, count: 29 }]);
  });

  it('subtracts a removal only from its own jarring', () => {
    const sold = jarring('j1', { lines: [{ grams: 500, count: 30 }], removals: [removal(500, 30)] });
    const other = jarring('j8', { lines: [{ grams: 500, count: 6 }] });
    expect(stockByOwner([sold, other], 'me')[0].rows[0].count).toBe(6);
  });
});
