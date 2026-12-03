import { create } from 'zustand';
import {
  addReminder as addReminderService,
  completeReminder as completeReminderService,
  deleteReminder as deleteReminderService,
  getApiaryReminders,
  getMyReminderDefaults,
  saveMyReminderDefaults,
} from '../services/reminderService';
import { messageForError } from '../utils/errorMessages';
import { DEFAULT_FOLLOW_UP_DAYS } from '../utils/reminderSuggestion';
import { sortReminders } from '../utils/reminderValidation';
import type { Reminder, ReminderDefaults, ReminderInput } from '../types/Reminder';

interface ReminderState {
  // Sorted reminders per apiary id; a missing key means not loaded yet.
  remindersByApiary: Record<string, Reminder[]>;
  error: string | undefined;
  // Story_015: the signed-in user's follow-up days; 14/7/9 until loaded.
  defaults: ReminderDefaults;
  loadDefaults: () => Promise<void>;
  saveDefaults: (defaults: ReminderDefaults) => Promise<void>;
  loadReminders: (apiaryId: string) => Promise<void>;
  addReminder: (apiaryId: string, input: ReminderInput) => Promise<void>;
  completeReminder: (apiaryId: string, reminderId: string) => Promise<void>;
  deleteReminder: (apiaryId: string, reminderId: string) => Promise<void>;
  reset: () => void;
}

export const useReminderStore = create<ReminderState>((set, get) => ({
  remindersByApiary: {},
  error: undefined,
  defaults: DEFAULT_FOLLOW_UP_DAYS,
  // Story_015: errors go to the caller (Settings shows them; the log screens keep the defaults).
  loadDefaults: async () => set({ defaults: await getMyReminderDefaults() }),
  saveDefaults: async (defaults) => {
    await saveMyReminderDefaults(defaults);
    set({ defaults });
  },
  // Story_012: load and sort an apiary's reminders (overdue first); errors are kept for the screen.
  loadReminders: async (apiaryId) => {
    set({ error: undefined });
    try {
      const reminders = sortReminders(await getApiaryReminders(apiaryId));
      set((state) => ({ remindersByApiary: { ...state.remindersByApiary, [apiaryId]: reminders } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  // Story_012: save, then reload so the reminder shows with its server-set creator.
  addReminder: async (apiaryId, input) => {
    await addReminderService(apiaryId, input);
    await get().loadReminders(apiaryId);
  },
  // Story_013: mark done, then reload so it shows in the done section with who and when.
  completeReminder: async (apiaryId, reminderId) => {
    await completeReminderService(reminderId);
    await get().loadReminders(apiaryId);
  },
  // Story_013: delete for everyone, then reload.
  deleteReminder: async (apiaryId, reminderId) => {
    await deleteReminderService(reminderId);
    await get().loadReminders(apiaryId);
  },
  reset: () => set({ remindersByApiary: {}, error: undefined, defaults: DEFAULT_FOLLOW_UP_DAYS }),
}));
