import { create } from 'zustand';
import { ServiceError } from '../services/serviceError';
import {
  createJarring as createJarringService,
  deleteJarring as deleteJarringService,
  getHoneyInventory,
  getJarSizesOf,
  getJarrableHarvests,
  removeJars as removeJarsService,
  updateJarring as updateJarringService,
} from '../services/jarringService';
import type { JarRemovalInput, JarrableHarvest, Jarring, JarringInput } from '../types/Jarring';

interface JarringState {
  // Harvests the user may jar that have honey left (Story_019); undefined until loaded.
  harvests: JarrableHarvest[] | undefined;
  // Jar sizes per owner id, for the owner of the chosen harvests.
  sizesByOwner: Record<string, number[]>;
  // The jarrings for the honey inventory (Story_020); undefined until loaded.
  inventory: Jarring[] | undefined;
  loadHarvests: () => Promise<void>;
  loadInventory: () => Promise<void>;
  loadSizesOf: (ownerId: string) => Promise<void>;
  createJarring: (input: JarringInput) => Promise<void>;
  removeJars: (input: JarRemovalInput) => Promise<void>;
  updateJarring: (jarringId: string, input: JarringInput) => Promise<void>;
  deleteJarring: (jarringId: string) => Promise<void>;
  reset: () => void;
}

/** Story_019/020/022/025: errors go to the caller (the honey screens show them). */
export const useJarringStore = create<JarringState>((set, get) => ({
  harvests: undefined,
  sizesByOwner: {},
  inventory: undefined,
  loadHarvests: async () => set({ harvests: await getJarrableHarvests() }),
  loadInventory: async () => set({ inventory: await getHoneyInventory() }),
  loadSizesOf: async (ownerId) => {
    const sizes = await getJarSizesOf(ownerId);
    set((state) => ({ sizesByOwner: { ...state.sizesByOwner, [ownerId]: sizes } }));
  },
  // Reload afterwards so the remaining kg and the inventory (shown under the jar screen) are up to date.
  createJarring: async (input) => {
    await createJarringService(input);
    await Promise.all([get().loadHarvests(), get().loadInventory()]);
  },
  // Story_022: reload so the jars left and the totals include the removal. When someone else took
  // the jars first (over_stock), reload too so the form shows what is really left, then rethrow.
  removeJars: async (input) => {
    try {
      await removeJarsService(input);
    } catch (error) {
      if (error instanceof ServiceError && error.reason === 'over_stock') await get().loadInventory().catch(() => undefined);
      throw error;
    }
    await get().loadInventory();
  },
  // Story_025: reload so the stock and the kg left on the harvests follow the change.
  updateJarring: async (jarringId, input) => {
    await updateJarringService(jarringId, input);
    await get().loadInventory();
  },
  deleteJarring: async (jarringId) => {
    await deleteJarringService(jarringId);
    await get().loadInventory();
  },
  reset: () => set({ harvests: undefined, sizesByOwner: {}, inventory: undefined }),
}));
