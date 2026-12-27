import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { notificationDate, parseNotificationTime, shouldNotify } from '../utils/reminderNotification';

// Story_021 (ADR006): local notifications on the device that created the reminder only.
// Both keys are per device, not per account (Arthur, 2026-12-08).
const TIME_KEY = 'hivemind.notificationTime';
const SCHEDULED_KEY = 'hivemind.reminderNotifications';
const CHANNEL_ID = 'reminders';

/** One scheduled notification, kept so it can be cancelled or moved to another time. */
export interface ScheduledNotification {
  notificationId: string;
  title: string;
  body: string;
  // Calendar date, YYYY-MM-DD.
  dueDate: string;
}

/**
 * Story_021 (ADR006): the stored map reminderId → scheduled notification. Entries with a wrong
 * shape are dropped, and unreadable storage counts as empty, so a damaged value never blocks
 * reminders (their notifications are then simply not cancelled).
 */
export function parseScheduledNotifications(value: unknown): Record<string, ScheduledNotification> {
  if (typeof value !== 'string') return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return {};
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  const result: Record<string, ScheduledNotification> = {};
  for (const [reminderId, entry] of Object.entries(parsed)) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { notificationId, title, body, dueDate } = entry as Record<string, unknown>; // shape checked below
    if (typeof notificationId === 'string' && typeof title === 'string' && typeof body === 'string' && typeof dueDate === 'string') {
      result[reminderId] = { notificationId, title, body, dueDate };
    }
  }
  return result;
}

async function readScheduled(): Promise<Record<string, ScheduledNotification>> {
  return parseScheduledNotifications(await AsyncStorage.getItem(SCHEDULED_KEY));
}

async function writeScheduled(scheduled: Record<string, ScheduledNotification>): Promise<void> {
  await AsyncStorage.setItem(SCHEDULED_KEY, JSON.stringify(scheduled));
}

/** The notification time of this device (Story_021); 08:00 when none is stored or storage fails. */
export async function getNotificationTime(): Promise<string> {
  try {
    return parseNotificationTime(await AsyncStorage.getItem(TIME_KEY));
  } catch {
    return parseNotificationTime(undefined);
  }
}

let isSetUp = false;

/**
 * Once per app run: show notifications also while the app is open, and create the Android channel
 * (ADR006). Not at import time, so web and tests never touch the native module.
 * Story_035: runs when the app starts, so a reminder planned in an earlier run also shows in the open app.
 */
export async function setUpNotifications(): Promise<void> {
  if (Platform.OS === 'web' || isSetUp) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  isSetUp = true;
}

/** INT-REMIND-001: asks once; when the permission is denied, reminders stay in the list only. */
async function hasPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Schedules one notification at `time` on its due date, if that moment is still to come. */
async function scheduleAt(
  reminderId: string,
  entry: Omit<ScheduledNotification, 'notificationId'>,
  time: string,
  scheduled: Record<string, ScheduledNotification>,
): Promise<void> {
  const at = notificationDate(entry.dueDate, time);
  if (!shouldNotify(at, new Date())) return;
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: { title: entry.title, body: entry.body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
  });
  scheduled[reminderId] = { ...entry, notificationId };
}

/**
 * Story_021, AC1: a notification on this device on the reminder's due date at the device's
 * notification time. Nothing on web, without permission (AC3), or when that moment has passed.
 */
export async function scheduleReminderNotification(
  reminderId: string,
  title: string,
  body: string,
  dueDate: string,
): Promise<void> {
  if (Platform.OS === 'web') return;
  // Story_035: the channel first; Android 13 and later only shows the permission question once one exists.
  await setUpNotifications();
  if (!(await hasPermission())) return;
  const scheduled = await readScheduled();
  await scheduleAt(reminderId, { title, body, dueDate }, await getNotificationTime(), scheduled);
  await writeScheduled(scheduled);
}

/** Story_021, AC2: a reminder done or deleted on this device no longer notifies. */
export async function cancelReminderNotification(reminderId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  const scheduled = await readScheduled();
  const entry = scheduled[reminderId];
  if (entry === undefined) return;
  await Notifications.cancelScheduledNotificationAsync(entry.notificationId);
  delete scheduled[reminderId];
  await writeScheduled(scheduled);
}

/**
 * Story_021: stores this device's notification time and moves the notifications already scheduled
 * to it. One whose new moment has passed is dropped (Arthur, 2026-12-08: no notification then).
 */
export async function storeNotificationTime(time: string): Promise<void> {
  await AsyncStorage.setItem(TIME_KEY, time);
  if (Platform.OS === 'web') return;
  const scheduled = await readScheduled();
  const moved: Record<string, ScheduledNotification> = {};
  for (const [reminderId, { notificationId, ...entry }] of Object.entries(scheduled)) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    await scheduleAt(reminderId, entry, time, moved);
  }
  await writeScheduled(moved);
}

/** On logout: the next person on this phone must not get the previous user's reminders. */
export async function cancelAllReminderNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(SCHEDULED_KEY);
}
