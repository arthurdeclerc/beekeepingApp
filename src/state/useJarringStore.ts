import { create } from 'zustand';
import {
  createJarring as createJarringService,
  getHoneyInventory,
  getJarSizesOf,
  getJarrableHarvests,
} from '../services/jarringService';
import type { JarrableHarvest, Jarring, JarringInput } from '../types/Jarring';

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
  reset: () => void;
}

/** Story_019/020: errors go to the caller (the honey screens show them). */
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
  reset: () => set({ harvests: undefined, sizesByOwner: {}, inventory: undefined }),
}));
