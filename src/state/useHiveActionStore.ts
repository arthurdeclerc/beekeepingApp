import { create } from 'zustand';
import { addNote as addNoteService, getHiveLog } from '../services/hiveActionService';
import { messageForError } from '../utils/errorMessages';
import type { HiveAction, NoteInput } from '../types/HiveAction';

interface HiveActionState {
  // Log per hive id; a missing key means that hive's log has not been loaded yet.
  logByHive: Record<string, HiveAction[]>;
  error: string | undefined;
  loadLog: (hiveId: string) => Promise<void>;
  addNote: (hiveId: string, input: NoteInput) => Promise<void>;
  reset: () => void;
}

export const useHiveActionStore = create<HiveActionState>((set, get) => ({
  logByHive: {},
  error: undefined,
  // Story_008: load a hive's log; errors are kept for the screen.
  loadLog: async (hiveId) => {
    set({ error: undefined });
    try {
      const log = await getHiveLog(hiveId);
      set((state) => ({ logByHive: { ...state.logByHive, [hiveId]: log } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  // Story_008: save a note, then reload so the entry shows with its server-set author and order.
  addNote: async (hiveId, input) => {
    await addNoteService(hiveId, input);
    await get().loadLog(hiveId);
  },
  reset: () => set({ logByHive: {}, error: undefined }),
}));
