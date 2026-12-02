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
  done_by_name: null,
  done_at: null,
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
      doneByName: undefined,
      doneAt: undefined,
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
    expect(() => parseReminder({ ...row, done_at: 5 })).toThrow(ServiceError);
  });
});

// Story_013: a done reminder keeps who finished it and when.
describe('parseReminder (done)', () => {
  it('maps the done fields', () => {
    const done = parseReminder({ ...row, done_by_name: 'Demo', done_at: '2026-12-02T09:00:00Z' });
    expect(done.doneByName).toBe('Demo');
    expect(done.doneAt).toBe('2026-12-02T09:00:00Z');
  });
});
