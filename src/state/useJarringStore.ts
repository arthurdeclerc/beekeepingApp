import { create } from 'zustand';
import { ServiceError } from '../services/serviceError';
import {
  createJarring as createJarringService,
  deleteJarRemoval as deleteJarRemovalService,
  deleteJarring as deleteJarringService,
  getHoneyInventory,
  getJarSizesOf,
  getJarrableHarvests,
  removeJars as removeJarsService,
  updateJarRemoval as updateJarRemovalService,
  updateJarring as updateJarringService,
} from '../services/jarringService';
import type { JarRemovalInput, JarrableHarvest, Jarring, JarringInput, RemovalReason } from '../types/Jarring';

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
  updateJarRemoval: (removalId: string, count: number, reason: RemovalReason) => Promise<void>;
  deleteJarRemoval: (removalId: string) => Promise<void>;
  reset: () => void;
}

/** Story_019/020/022/025/026: errors go to the caller (the honey screens show them). */
export const useJarringStore = create<JarringState>((set, get) => {
  /**
   * Story_041: reloads after a saved change. A failed reload is not a failed change: reporting it as one
   * makes the user save again, which jars or removes twice. The old stock is dropped, because showing
   * it would look like nothing was saved; the honey screen then offers to load again.
   */
  const reloadInventory = () => get().loadInventory().catch(() => set({ inventory: undefined }));

  /**
   * Story_022/026: runs a change of the jars in stock, then reloads so the jars left and the totals
   * follow. When someone else took the jars first (over_stock), it reloads too, so the form shows
   * what is really left, and rethrows.
   */
  const changeStock = async (change: () => Promise<void>) => {
    try {
      await change();
    } catch (error) {
      if (error instanceof ServiceError && error.reason === 'over_stock') await get().loadInventory().catch(() => undefined);
      throw error;
    }
    await reloadInventory();
  };

  return {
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
  // Story_041: when that fails the old harvests stay; create_jarring checks the kg left again.
  createJarring: async (input) => {
    await createJarringService(input);
    await Promise.all([get().loadHarvests().catch(() => undefined), reloadInventory()]);
  },
  removeJars: (input) => changeStock(() => removeJarsService(input)),
  updateJarRemoval: (removalId, count, reason) => changeStock(() => updateJarRemovalService(removalId, count, reason)),
  deleteJarRemoval: (removalId) => changeStock(() => deleteJarRemovalService(removalId)),
  // Story_025: reload so the stock and the kg left on the harvests follow the change.
  updateJarring: async (jarringId, input) => {
    await updateJarringService(jarringId, input);
    await reloadInventory();
  },
  deleteJarring: async (jarringId) => {
    await deleteJarringService(jarringId);
    await reloadInventory();
  },
  reset: () => set({ harvests: undefined, sizesByOwner: {}, inventory: undefined }),
  };
});
