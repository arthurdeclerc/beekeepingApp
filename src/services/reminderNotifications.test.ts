import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { parseScheduledNotifications, scheduleReminderNotification, setUpNotifications } from './reminderNotifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('n1')),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Story_021 (ADR006): the stored map reminderId → scheduled notification.
const entry = { notificationId: 'n1', title: 'Check varroa', body: 'Hive 1 · due today', dueDate: '2026-12-24' };

describe('parseScheduledNotifications', () => {
  it('reads the stored map', () => {
    expect(parseScheduledNotifications(JSON.stringify({ r1: entry }))).toEqual({ r1: entry });
  });

  it('drops entries with a wrong shape and keeps the rest', () => {
    const stored = JSON.stringify({ r1: entry, r2: { ...entry, notificationId: 5 }, r3: 'x', r4: null });
    expect(parseScheduledNotifications(stored)).toEqual({ r1: entry });
  });

  it.each([null, undefined, '', 'not json', '[]', '42', 'null'])('is empty for %p', (value) => {
    expect(parseScheduledNotifications(value)).toEqual({});
  });
});

// Story_035
describe('setting up notifications', () => {
  it('does nothing on web', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    await setUpNotifications();
    platform.restore();
    expect(Notifications.setNotificationHandler).not.toHaveBeenCalled();
  });

  it('creates the channel before it asks for permission, then schedules (AC2)', async () => {
    await scheduleReminderNotification('r1', 'Check varroa', 'Hive 1', '2999-01-01');
    const [channel] = jest.mocked(Notifications.setNotificationChannelAsync).mock.invocationCallOrder;
    const [ask] = jest.mocked(Notifications.requestPermissionsAsync).mock.invocationCallOrder;
    expect(channel).toBeLessThan(ask);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('runs once per app run', async () => {
    await setUpNotifications();
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
  });
});
