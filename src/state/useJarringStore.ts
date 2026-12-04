import { create } from 'zustand';
import { createJarring as createJarringService, getJarSizesOf, getJarrableHarvests } from '../services/jarringService';
import type { JarrableHarvest, JarringInput } from '../types/Jarring';

interface JarringState {
  // Harvests the user may jar that have honey left (Story_019); undefined until loaded.
  harvests: JarrableHarvest[] | undefined;
  // Jar sizes per owner id, for the owner of the chosen harvests.
  sizesByOwner: Record<string, number[]>;
  loadHarvests: () => Promise<void>;
  loadSizesOf: (ownerId: string) => Promise<void>;
  createJarring: (input: JarringInput) => Promise<void>;
  reset: () => void;
}

/** Story_019: errors go to the caller (the jarring screen shows them). */
export const useJarringStore = create<JarringState>((set, get) => ({
  harvests: undefined,
  sizesByOwner: {},
  loadHarvests: async () => set({ harvests: await getJarrableHarvests() }),
  loadSizesOf: async (ownerId) => {
    const sizes = await getJarSizesOf(ownerId);
    set((state) => ({ sizesByOwner: { ...state.sizesByOwner, [ownerId]: sizes } }));
  },
  // Reload afterwards so the remaining kg per harvest is up to date.
  createJarring: async (input) => {
    await createJarringService(input);
    await get().loadHarvests();
  },
  reset: () => set({ harvests: undefined, sizesByOwner: {} }),
}));
