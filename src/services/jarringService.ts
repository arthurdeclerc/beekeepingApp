import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import { HONEY_TYPES } from '../utils/honeyHarvestValidation';
import { REMOVAL_REASONS } from '../utils/jarRemovalValidation';
import type {
  JarRemoval,
  JarRemovalInput,
  JarrableHarvest,
  Jarring,
  JarringInput,
  JarringSource,
  RemovalReason,
} from '../types/Jarring';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks one row from `jarrable_harvests` and turns it into a JarrableHarvest (Story_019).
 * kg columns are numeric and arrive as numbers. An owner without name and email can't occur
 * (their harvests are deleted with the account), so owner_name must be text.
 * Throws ServiceError('unknown') for a wrong shape.
 */
export function parseJarrableHarvest(row: unknown): JarrableHarvest {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const {
    id,
    lot_number: lotNumber,
    honey_type: honeyType,
    harvest_year: harvestYear,
    harvest_date: harvestDate,
    kg,
    remaining_kg: remainingKg,
    hive_name: hiveName,
    apiary_name: apiaryName,
    owner_id: ownerId,
    owner_name: ownerName,
  } = row;
  const type = HONEY_TYPES.find((candidate) => candidate === honeyType);
  if (
    typeof id !== 'string' ||
    typeof lotNumber !== 'string' ||
    type === undefined ||
    typeof harvestYear !== 'number' ||
    typeof harvestDate !== 'string' ||
    typeof kg !== 'number' ||
    typeof remainingKg !== 'number' ||
    typeof hiveName !== 'string' ||
    typeof apiaryName !== 'string' ||
    typeof ownerId !== 'string' ||
    typeof ownerName !== 'string'
  ) {
    throw new ServiceError('unknown');
  }
  return { id, lotNumber, honeyType: type, harvestYear, harvestDate, kg, remainingKg, hiveName, apiaryName, ownerId, ownerName };
}

/**
 * Loads the harvests the signed-in user may jar that still have honey left, oldest first
 * (Story_019, BR-STOCK-001: own harvests, or from apiaries where the user is contributor+).
 */
export async function getJarrableHarvests(): Promise<JarrableHarvest[]> {
  const { data, error } = await supabase.rpc('jarrable_harvests');
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseJarrableHarvest);
}

/**
 * Loads an owner's jar sizes in grams (Story_018/019): jarring offers the sizes of the honey's
 * owner. Empty when the user may not jar any of that owner's harvests.
 */
export async function getJarSizesOf(ownerId: string): Promise<number[]> {
  const { data, error } = await supabase.rpc('jar_sizes_of', { p_owner: ownerId });
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map((grams: unknown) => {
    if (typeof grams !== 'number' || !Number.isInteger(grams)) throw new ServiceError('unknown');
    return grams;
  });
}

/**
 * Saves a jarring (Story_019, CAP-011) in one database transaction that locks the harvests.
 * Errors: 'over_remaining' when another jarring used the honey first; 'forbidden' without rights;
 * 'invalid' for mixed harvests, too heavy jars or an unknown jar size (the form checks these first).
 */
export async function createJarring(input: JarringInput): Promise<void> {
  const { error } = await supabase.rpc('create_jarring', {
    p_jarring_date: input.jarringDate,
    p_sources: input.sources.map((source) => ({ harvest_id: source.harvestId, kg: source.kg })),
    p_lines: input.lines,
  });
  if (error !== null) throw toServiceError(error);
}

/** One `{grams, count}` of a jarring's lines; throws ServiceError('unknown') for a wrong shape. */
function parseLine(value: unknown): { grams: number; count: number } {
  if (!isRecord(value)) throw new ServiceError('unknown');
  const { grams, count } = value;
  if (typeof grams !== 'number' || typeof count !== 'number') throw new ServiceError('unknown');
  return { grams, count };
}

/**
 * One source of a jarring (Story_020). apiary_id is null once the apiary was deleted; it becomes
 * undefined (BR-STOCK-003). Throws ServiceError('unknown') for a wrong shape.
 */
function parseSource(value: unknown): JarringSource {
  if (!isRecord(value)) throw new ServiceError('unknown');
  const {
    lot_number: lotNumber,
    hive_name: hiveName,
    hive_deleted: hiveDeleted,
    apiary_id: apiaryId,
    apiary_name: apiaryName,
    kg_used: kgUsed,
    harvest_id: harvestId,
    kg_left: kgLeft,
  } = value;
  if (
    typeof harvestId !== 'string' ||
    typeof kgLeft !== 'number' ||
    typeof lotNumber !== 'string' ||
    typeof hiveName !== 'string' ||
    typeof hiveDeleted !== 'boolean' ||
    (apiaryId !== null && typeof apiaryId !== 'string') ||
    typeof apiaryName !== 'string' ||
    typeof kgUsed !== 'number'
  ) {
    throw new ServiceError('unknown');
  }
  return { harvestId, lotNumber, hiveName, hiveDeleted, apiaryId: apiaryId ?? undefined, apiaryName, kgUsed, kgLeft };
}

/** One removal of a jarring (Story_022); throws ServiceError('unknown') for a wrong shape. */
function parseRemoval(value: unknown): JarRemoval {
  if (!isRecord(value)) throw new ServiceError('unknown');
  const { id, grams, count, reason, removed_by_name: removedByName, removed_at: removedAt } = value;
  const knownReason = REMOVAL_REASONS.find((candidate) => candidate === reason);
  if (
    typeof id !== 'string' ||
    typeof grams !== 'number' ||
    typeof count !== 'number' ||
    knownReason === undefined ||
    typeof removedByName !== 'string' ||
    typeof removedAt !== 'string'
  ) {
    throw new ServiceError('unknown');
  }
  return { id, grams, count, reason: knownReason, removedByName, removedAt };
}

/**
 * Checks one row from `honey_inventory` and turns it into a Jarring (Story_020): lines, sources
 * and removals (Story_022) arrive as JSON arrays. Throws ServiceError('unknown') for a wrong shape.
 */
export function parseJarring(row: unknown): Jarring {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const {
    id,
    owner_id: ownerId,
    owner_name: ownerName,
    jarring_date: jarringDate,
    honey_type: honeyType,
    harvest_year: harvestYear,
    lines,
    sources,
    removals,
    can_edit: canEdit,
  } = row;
  const type = HONEY_TYPES.find((candidate) => candidate === honeyType);
  if (
    typeof id !== 'string' ||
    typeof ownerId !== 'string' ||
    typeof ownerName !== 'string' ||
    typeof jarringDate !== 'string' ||
    type === undefined ||
    typeof harvestYear !== 'number' ||
    !Array.isArray(lines) ||
    !Array.isArray(sources) ||
    !Array.isArray(removals) ||
    typeof canEdit !== 'boolean'
  ) {
    throw new ServiceError('unknown');
  }
  return {
    id,
    ownerId,
    ownerName,
    jarringDate,
    honeyType: type,
    harvestYear,
    lines: lines.map(parseLine),
    sources: sources.map(parseSource),
    removals: removals.map(parseRemoval),
    canEdit,
  };
}

/**
 * Loads the jarrings the signed-in user may see, newest first (Story_020, BR-STOCK-002): all of
 * their own, plus those with honey from an apiary where they are contributor+. Read-only: none.
 */
export async function getHoneyInventory(): Promise<Jarring[]> {
  const { data, error } = await supabase.rpc('honey_inventory');
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseJarring);
}

/**
 * Takes jars of one size out of one jarring (Story_022) in a database transaction that locks the
 * jarring. Errors: 'over_stock' when fewer jars are left (someone removed them first); 'forbidden'
 * without rights (read-only); 'invalid' for an unknown size or count (the form checks these first).
 */
export async function removeJars(input: JarRemovalInput): Promise<void> {
  const { error } = await supabase.rpc('remove_jars', {
    p_jarring: input.jarringId,
    p_grams: input.grams,
    p_count: input.count,
    p_reason: input.reason,
  });
  if (error !== null) throw toServiceError(error);
}

/**
 * Saves a changed jarring (Story_025): date, kg per source (same harvests, OQ-030) and jar lines;
 * a size left out is dropped. One transaction with the same locks as create_jarring. Errors:
 * 'over_remaining' when the honey was used by someone else first; 'forbidden' without rights;
 * 'invalid' for too heavy jars, fewer jars than removed or another harvest (the form checks these).
 */
export async function updateJarring(jarringId: string, input: JarringInput): Promise<void> {
  const { error } = await supabase.rpc('update_jarring', {
    p_jarring: jarringId,
    p_jarring_date: input.jarringDate,
    p_sources: input.sources.map((source) => ({ harvest_id: source.harvestId, kg: source.kg })),
    p_lines: input.lines,
  });
  if (error !== null) throw toServiceError(error);
}

/**
 * Deletes a jarring (Story_025): its kg go back to the harvests, its jars leave the stock.
 * Errors: 'has_removals' while jars of it were removed (undo them first); 'forbidden' without rights.
 */
export async function deleteJarring(jarringId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_jarring', { p_jarring: jarringId });
  if (error !== null) throw toServiceError(error);
}

/**
 * Changes the count and reason of a removal (Story_026); its jar size stays. Locks the jarring
 * like remove_jars. Errors: 'over_stock' when fewer jars are left than the new count needs;
 * 'forbidden' without rights; 'not_found' when the removal was undone meanwhile.
 */
export async function updateJarRemoval(removalId: string, count: number, reason: RemovalReason): Promise<void> {
  const { error } = await supabase.rpc('update_jar_removal', { p_removal: removalId, p_count: count, p_reason: reason });
  if (error !== null) throw toServiceError(error);
}

/** Undoes a removal (Story_026): its jars are back in the stock. Errors: 'forbidden', 'not_found'. */
export async function deleteJarRemoval(removalId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_jar_removal', { p_removal: removalId });
  if (error !== null) throw toServiceError(error);
}
