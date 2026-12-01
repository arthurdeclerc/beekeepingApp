import { parseReminder } from './reminderService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_012: rows from apiary_reminders.
const row = {
  id: 'r1',
  hive_id: 'h1',
  hive_name: 'Hive 3',
  title: 'Check queen',
  due_date: '2026-12-08',
  created_by_name: 'Demo',
  created_at: '2026-12-01T10:00:00Z',
};

describe('parseReminder', () => {
  it('parses a hive reminder', () => {
    expect(parseReminder(row)).toEqual({
      id: 'r1',
      hiveId: 'h1',
      hiveName: 'Hive 3',
      title: 'Check queen',
      dueDate: '2026-12-08',
      createdByName: 'Demo',
      createdAt: '2026-12-01T10:00:00Z',
    });
  });

  it('maps nulls to undefined and a missing creator to "Former member"', () => {
    const reminder = parseReminder({ ...row, hive_id: null, hive_name: null, created_by_name: null });
    expect(reminder.hiveId).toBeUndefined();
    expect(reminder.hiveName).toBeUndefined();
    expect(reminder.createdByName).toBe('Former member');
  });

  it('rejects rows with a wrong shape', () => {
    expect(() => parseReminder(null)).toThrow(ServiceError);
    expect(() => parseReminder({ ...row, title: 3 })).toThrow(ServiceError);
    expect(() => parseReminder({ ...row, due_date: undefined })).toThrow(ServiceError);
  });
});
