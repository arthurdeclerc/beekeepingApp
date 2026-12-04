import { supabase } from './supabaseClient';
import { ServiceError, toServiceError } from './serviceError';
import { HONEY_TYPES } from '../utils/honeyHarvestValidation';
import type { HoneyHarvest, HoneyHarvestInput } from '../types/HoneyHarvest';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks one row from `hive_harvests` and turns it into a HoneyHarvest (Story_017).
 * kg is a numeric column; it arrives as a number. An author without name and email (deleted
 * account) is shown as "Former member". kg_used is the kg already in jars (Story_019).
 * harvested_in is set only after the hive moved to another apiary (Story_016, BR-MOVE-004).
 * Throws ServiceError('unknown') for a wrong shape.
 */
export function parseHoneyHarvest(row: unknown): HoneyHarvest {
  if (!isRecord(row)) throw new ServiceError('unknown');
  const {
    id,
    harvest_date: harvestDate,
    kg,
    honey_type: honeyType,
    lot_number: lotNumber,
    author_name: authorName,
    created_at: createdAt,
    can_manage: canManage,
    kg_used: kgUsed,
    harvested_in: harvestedIn,
  } = row;
  const type = HONEY_TYPES.find((candidate) => candidate === honeyType);
  if (
    typeof id !== 'string' ||
    typeof harvestDate !== 'string' ||
    typeof kg !== 'number' ||
    type === undefined ||
    typeof lotNumber !== 'string' ||
    typeof createdAt !== 'string' ||
    typeof canManage !== 'boolean' ||
    typeof kgUsed !== 'number' ||
    (authorName !== null && typeof authorName !== 'string') ||
    (harvestedIn !== null && typeof harvestedIn !== 'string')
  ) {
    throw new ServiceError('unknown');
  }
  return {
    type: 'honey_harvest',
    id,
    harvestDate,
    kg,
    honeyType: type,
    lotNumber,
    authorName: authorName ?? 'Former member',
    createdAt,
    canManage,
    kgUsed,
    harvestedIn: harvestedIn ?? undefined,
  };
}

/** Loads the harvests of one hive for its log (Story_017); only members get rows (hive_harvests). */
export async function getHiveHarvests(hiveId: string): Promise<HoneyHarvest[]> {
  const { data, error } = await supabase.rpc('hive_harvests', { target_hive: hiveId });
  if (error !== null) throw toServiceError(error);
  if (!Array.isArray(data)) throw new ServiceError('unknown');
  return data.map(parseHoneyHarvest);
}

/**
 * Records a harvest on a hive (Story_017, CAP-010). The database sets owner, apiary, author and
 * the next lot number (INV-HONEY-001) and rejects read-only members ('forbidden') and kg outside
 * 0-100 ('invalid').
 */
export async function addHarvest(hiveId: string, input: HoneyHarvestInput): Promise<void> {
  const { error } = await supabase.from('honey_harvests').insert({
    hive_id: hiveId,
    harvest_date: input.harvestDate,
    kg: input.kg,
    honey_type: input.honeyType,
  });
  if (error !== null) throw toServiceError(error);
}

/**
 * Saves changes to a harvest: date, kg, type and lot number (Story_017). A lot number the owner
 * already uses gives 'duplicate' (AC3); no rights means 0 rows, reported as 'forbidden'.
 */
export async function updateHarvest(harvestId: string, input: HoneyHarvestInput): Promise<void> {
  const { data, error } = await supabase
    .from('honey_harvests')
    .update({
      harvest_date: input.harvestDate,
      kg: input.kg,
      honey_type: input.honeyType,
      ...(input.lotNumber === undefined ? {} : { lot_number: input.lotNumber }),
    })
    .eq('id', harvestId)
    .select('id');
  if (error !== null) throw toServiceError(error);
  if (data.length === 0) throw new ServiceError('forbidden');
}

/** Deletes a harvest (Story_017); same rights as editing, 0 rows is reported as 'forbidden'. */
export async function deleteHarvest(harvestId: string): Promise<void> {
  const { data, error } = await supabase.from('honey_harvests').delete().eq('id', harvestId).select('id');
  if (error !== null) throw toServiceError(error);
  if (data.length === 0) throw new ServiceError('forbidden');
}
