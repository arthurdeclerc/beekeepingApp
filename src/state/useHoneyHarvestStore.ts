import { create } from 'zustand';
import {
  addHarvest as addHarvestService,
  deleteHarvest as deleteHarvestService,
  getHiveHarvests,
  updateHarvest as updateHarvestService,
} from '../services/honeyHarvestService';
import { messageForError } from '../utils/errorMessages';
import type { HoneyHarvest, HoneyHarvestInput } from '../types/HoneyHarvest';

interface HoneyHarvestState {
  // Harvests per hive id; a missing key means not loaded yet.
  harvestsByHive: Record<string, HoneyHarvest[]>;
  error: string | undefined;
  loadHarvests: (hiveId: string) => Promise<void>;
  addHarvest: (hiveId: string, input: HoneyHarvestInput) => Promise<void>;
  updateHarvest: (hiveId: string, harvestId: string, input: HoneyHarvestInput) => Promise<void>;
  deleteHarvest: (hiveId: string, harvestId: string) => Promise<void>;
  reset: () => void;
}

export const useHoneyHarvestStore = create<HoneyHarvestState>((set, get) => ({
  harvestsByHive: {},
  error: undefined,
  // Story_017: load a hive's harvests for its log; errors are kept for the screen.
  loadHarvests: async (hiveId) => {
    set({ error: undefined });
    try {
      const harvests = await getHiveHarvests(hiveId);
      set((state) => ({ harvestsByHive: { ...state.harvestsByHive, [hiveId]: harvests } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  // Story_017: save, then reload so the harvest shows with its server-set lot number.
  addHarvest: async (hiveId, input) => {
    await addHarvestService(hiveId, input);
    await get().loadHarvests(hiveId);
  },
  updateHarvest: async (hiveId, harvestId, input) => {
    await updateHarvestService(harvestId, input);
    await get().loadHarvests(hiveId);
  },
  deleteHarvest: async (hiveId, harvestId) => {
    await deleteHarvestService(harvestId);
    await get().loadHarvests(hiveId);
  },
  reset: () => set({ harvestsByHive: {}, error: undefined }),
}));
