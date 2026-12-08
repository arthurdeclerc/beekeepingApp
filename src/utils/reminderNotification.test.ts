import {
  DEFAULT_NOTIFICATION_TIME,
  notificationDate,
  parseNotificationTime,
  shouldNotify,
  validateNotificationTime,
} from './reminderNotification';

// Story_021: the notification time per device and when a reminder's notification fires.
describe('parseNotificationTime', () => {
  it('keeps a valid stored time', () => {
    expect(parseNotificationTime('06:30')).toBe('06:30');
  });

  it.each([null, undefined, '', '8:00', '24:00', '07:60', 800])('falls back to 08:00 for %p', (value) => {
    expect(parseNotificationTime(value)).toBe(DEFAULT_NOTIFICATION_TIME);
  });
});

describe('validateNotificationTime', () => {
  it('accepts HH:MM from 00:00 to 23:59, with spaces around it', () => {
    expect(validateNotificationTime('00:00')).toBeUndefined();
    expect(validateNotificationTime(' 23:59 ')).toBeUndefined();
  });

  it.each(['', '8', '8:00', '24:00', '12:5', 'noon'])('rejects %p', (text) => {
    expect(validateNotificationTime(text)).toBe('Enter a time as HH:MM, for example 08:00.');
  });
});

describe('notificationDate', () => {
  it('is the due date at the notification time, in local time (AC1)', () => {
    const at = notificationDate('2026-12-24', '08:15');
    expect([at.getFullYear(), at.getMonth(), at.getDate(), at.getHours(), at.getMinutes()]).toEqual([2026, 11, 24, 8, 15]);
  });
});

describe('shouldNotify', () => {
  const now = new Date(2026, 11, 8, 14, 0);

  it('notifies for a moment still to come', () => {
    expect(shouldNotify(notificationDate('2026-12-09', '08:00'), now)).toBe(true);
    expect(shouldNotify(notificationDate('2026-12-08', '20:00'), now)).toBe(true);
  });

  it('skips a reminder due today whose time passed, and an overdue one (Arthur, 2026-12-08)', () => {
    expect(shouldNotify(notificationDate('2026-12-08', '08:00'), now)).toBe(false);
    expect(shouldNotify(notificationDate('2026-12-01', '08:00'), now)).toBe(false);
  });
});
