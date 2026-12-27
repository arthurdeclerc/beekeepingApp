import { HONEY_TYPES } from './honeyHarvestValidation';
import type { HoneyType } from '../types/HoneyHarvest';
import type { Jarring, JarringSource } from '../types/Jarring';

/** A source apiary to filter on; a deleted apiary is told apart by its name (BR-STOCK-003). */
export interface ApiaryFilterOption {
  key: string;
  label: string;
}

/** One line of the stock: jars of one type, year and size. */
export interface StockRow {
  honeyType: HoneyType;
  harvestYear: number;
  grams: number;
  count: number;
}

/** The stock of one owner (agreed 2026-12-04: totals per owner). */
export interface OwnerStock {
  ownerId: string;
  ownerName: string;
  rows: StockRow[];
}

/** Story_039: "1 jar", "2 jars". */
export function jarsText(count: number): string {
  return `${count} ${count === 1 ? 'jar' : 'jars'}`;
}

/** The filter key of a source's apiary: its id, or its name once the apiary was deleted. */
export function apiaryKey(source: JarringSource): string {
  return source.apiaryId ?? `deleted:${source.apiaryName}`;
}

/** OQ-024: a jarring is "mixed" when its honey came from more than one apiary. */
export function isMixed(jarring: Jarring): boolean {
  return new Set(jarring.sources.map(apiaryKey)).size > 1;
}

/** The source apiaries in the jarrings, once each, sorted by name; deleted ones are labelled. */
export function apiaryFilterOptions(jarrings: Jarring[]): ApiaryFilterOption[] {
  const options = new Map<string, string>();
  for (const source of jarrings.flatMap((jarring) => jarring.sources)) {
    options.set(apiaryKey(source), source.apiaryId === undefined ? `${source.apiaryName} (deleted)` : source.apiaryName);
  }
  return [...options].map(([key, label]) => ({ key, label })).sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * Story_020, AC2 / OQ-024: the jarrings with at least one source from the apiary; undefined keeps
 * them all. A mixed jarring stays whole (no split).
 */
export function filterByApiary(jarrings: Jarring[], key: string | undefined): Jarring[] {
  if (key === undefined) return jarrings;
  return jarrings.filter((jarring) => jarring.sources.some((source) => apiaryKey(source) === key));
}

/**
 * Story_022 (ADR005, INV-STOCK-001): the jars of a jarring still in stock per size: each jar line
 * minus the removals of that size. `filled` is the line's original count. Sizes stay in line order.
 */
export function jarsLeft(jarring: Jarring): { grams: number; filled: number; left: number }[] {
  return jarring.lines.map((line) => ({
    grams: line.grams,
    filled: line.count,
    left: line.count - jarring.removals.filter((removal) => removal.grams === line.grams).reduce((sum, removal) => sum + removal.count, 0),
  }));
}

/**
 * Story_020, AC1 (ADR005): adds up the jars left (Story_022: lines minus removals) per owner, then
 * per honey type, harvest year and jar size. The signed-in user's own stock comes first, other
 * owners by name. Rows: newest year first, then the honey type order of DEC-004, then the
 * smallest jar first.
 */
export function stockByOwner(jarrings: Jarring[], myId: string | undefined): OwnerStock[] {
  const owners = new Map<string, { ownerName: string; counts: Map<string, StockRow> }>();
  for (const jarring of jarrings) {
    const owner = owners.get(jarring.ownerId) ?? { ownerName: jarring.ownerName, counts: new Map() };
    owners.set(jarring.ownerId, owner);
    for (const line of jarsLeft(jarring)) {
      const key = `${jarring.honeyType}|${jarring.harvestYear}|${line.grams}`;
      const row = owner.counts.get(key) ?? {
        honeyType: jarring.honeyType,
        harvestYear: jarring.harvestYear,
        grams: line.grams,
        count: 0,
      };
      row.count += line.left;
      owner.counts.set(key, row);
    }
  }
  const byRow = (a: StockRow, b: StockRow) =>
    b.harvestYear - a.harvestYear ||
    HONEY_TYPES.indexOf(a.honeyType) - HONEY_TYPES.indexOf(b.honeyType) ||
    a.grams - b.grams;
  return [...owners]
    .map(([ownerId, { ownerName, counts }]) => ({ ownerId, ownerName, rows: [...counts.values()].sort(byRow) }))
    .sort((a, b) => Number(b.ownerId === myId) - Number(a.ownerId === myId) || a.ownerName.localeCompare(b.ownerName));
}
