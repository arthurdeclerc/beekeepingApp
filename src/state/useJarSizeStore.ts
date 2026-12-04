import { create } from 'zustand';
import { addJarSize, getMyJarSizes, removeJarSize } from '../services/jarSizeService';

interface JarSizeState {
  // The signed-in user's jar sizes in grams, smallest first (Story_018).
  sizes: number[];
  loadSizes: () => Promise<void>;
  addSize: (grams: number) => Promise<void>;
  removeSize: (grams: number) => Promise<void>;
  reset: () => void;
}

/** Story_018: errors go to the caller (the jar size list in Settings shows them). */
export const useJarSizeStore = create<JarSizeState>((set, get) => ({
  sizes: [],
  loadSizes: async () => set({ sizes: await getMyJarSizes() }),
  // Reload after a change so the list matches the database (also after a change on another device).
  addSize: async (grams) => {
    await addJarSize(grams);
    await get().loadSizes();
  },
  removeSize: async (grams) => {
    await removeJarSize(grams);
    await get().loadSizes();
  },
  reset: () => set({ sizes: [] }),
}));
