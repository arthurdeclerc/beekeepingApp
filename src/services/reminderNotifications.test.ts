import { parseScheduledNotifications } from './reminderNotifications';

jest.mock('expo-notifications', () => ({}));
jest.mock('@react-native-async-storage/async-storage', () => ({}));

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
