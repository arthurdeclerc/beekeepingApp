import { create } from 'zustand';
import {
  addReminder as addReminderService,
  completeReminder as completeReminderService,
  deleteReminder as deleteReminderService,
  getApiaryReminders,
  getMyReminderDefaults,
  saveMyReminderDefaults,
} from '../services/reminderService';
import {
  cancelReminderNotification,
  getNotificationTime,
  scheduleReminderNotification,
  setUpNotifications,
  storeNotificationTime,
} from '../services/reminderNotifications';
import { messageForError } from '../utils/errorMessages';
import { DEFAULT_NOTIFICATION_TIME } from '../utils/reminderNotification';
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
  // Story_021: this device's notification time (HH:MM); 08:00 until loaded.
  notificationTime: string;
  loadNotificationTime: () => Promise<void>;
  // Story_035: call once when the app starts.
  setUpNotifications: () => Promise<void>;
  saveNotificationTime: (time: string) => Promise<void>;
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
  // Story_021: then a notification on this device; a notification problem never fails the saved
  // reminder (INT-REMIND-001: it is in the list anyway).
  addReminder: async (apiaryId, input) => {
    const reminderId = await addReminderService(apiaryId, input);
    await get().loadReminders(apiaryId);
    const hiveName = get().remindersByApiary[apiaryId]?.find((reminder) => reminder.id === reminderId)?.hiveName;
    await scheduleReminderNotification(
      reminderId,
      input.title.trim(),
      `${hiveName ?? 'Whole apiary'} · due today`,
      input.dueDate,
    ).catch(() => undefined);
  },
  // Story_013: mark done, then reload so it shows in the done section with who and when.
  // Story_021, AC2: done before the due date means no notification on this device.
  completeReminder: async (apiaryId, reminderId) => {
    await completeReminderService(reminderId);
    await cancelReminderNotification(reminderId).catch(() => undefined);
    await get().loadReminders(apiaryId);
  },
  // Story_013: delete for everyone, then reload. Story_021, AC2: and cancel its notification.
  // shortcut: a reminder done or deleted on another device still notifies here; sync on load if users ask.
  deleteReminder: async (apiaryId, reminderId) => {
    await deleteReminderService(reminderId);
    await cancelReminderNotification(reminderId).catch(() => undefined);
    await get().loadReminders(apiaryId);
  },
  notificationTime: DEFAULT_NOTIFICATION_TIME,
  loadNotificationTime: async () => set({ notificationTime: await getNotificationTime() }),
  // A notification problem never stops the app from starting.
  setUpNotifications: () => setUpNotifications().catch(() => undefined),
  // Story_021: errors go to the caller (Settings shows them).
  saveNotificationTime: async (time) => {
    await storeNotificationTime(time);
    set({ notificationTime: time });
  },
  // The notification time belongs to the device, not the account, so it stays.
  reset: () => set({ remindersByApiary: {}, error: undefined, defaults: DEFAULT_FOLLOW_UP_DAYS }),
}));
