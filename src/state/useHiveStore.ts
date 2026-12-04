import { create } from 'zustand';
import {
  createHive as createHiveService,
  getHiveLocations,
  getHives,
  moveHive as moveHiveService,
  updateHive as updateHiveService,
} from '../services/hiveService';
import { messageForError } from '../utils/errorMessages';
import type { Hive, HiveInput, HiveMove } from '../types/Hive';

interface HiveState {
  // Hives per apiary id; a missing key means that apiary has not been loaded yet.
  hivesByApiary: Record<string, Hive[]>;
  // Story_016: location history per hive id; missing means not loaded yet.
  locationsByHive: Record<string, HiveMove[]>;
  error: string | undefined;
  loadHives: (apiaryId: string) => Promise<void>;
  createHive: (apiaryId: string, input: HiveInput) => Promise<Hive>;
  updateHive: (apiaryId: string, hiveId: string, input: HiveInput) => Promise<Hive>;
  loadLocations: (hiveId: string) => Promise<void>;
  moveHive: (fromApiaryId: string, hiveId: string, targetApiaryId: string) => Promise<void>;
  reset: () => void;
}

const byName = (a: Hive, b: Hive): number =>
  a.name.localeCompare(b.name, undefined, { numeric: true });

export const useHiveStore = create<HiveState>((set, get) => ({
  hivesByApiary: {},
  locationsByHive: {},
  error: undefined,
  loadHives: async (apiaryId) => {
    set({ error: undefined });
    try {
      const hives = await getHives(apiaryId);
      set((state) => ({ hivesByApiary: { ...state.hivesByApiary, [apiaryId]: hives } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  createHive: async (apiaryId, input) => {
    const hive = await createHiveService(apiaryId, input);
    set((state) => ({
      hivesByApiary: {
        ...state.hivesByApiary,
        // A reload that finished meanwhile may already contain it: never add it twice.
        [apiaryId]: [...(state.hivesByApiary[apiaryId] ?? []).filter((candidate) => candidate.id !== hive.id), hive].sort(
          byName,
        ),
      },
    }));
    return hive;
  },
  updateHive: async (apiaryId, hiveId, input) => {
    const updated = await updateHiveService(hiveId, input);
    set((state) => ({
      hivesByApiary: {
        ...state.hivesByApiary,
        [apiaryId]: (state.hivesByApiary[apiaryId] ?? [])
          .map((hive) => (hive.id === hiveId ? updated : hive))
          .sort(byName),
      },
    }));
    return updated;
  },
  loadLocations: async (hiveId) => {
    try {
      const moves = await getHiveLocations(hiveId);
      set((state) => ({ locationsByHive: { ...state.locationsByHive, [hiveId]: moves } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  // Story_016: both apiaries' hive lists change, so reload both; errors go to the move screen.
  moveHive: async (fromApiaryId, hiveId, targetApiaryId) => {
    await moveHiveService(hiveId, targetApiaryId);
    await Promise.all([get().loadHives(fromApiaryId), get().loadHives(targetApiaryId), get().loadLocations(hiveId)]);
  },
  // Called on logout so the next user never sees someone else's data.
  reset: () => set({ hivesByApiary: {}, locationsByHive: {}, error: undefined }),
}));
