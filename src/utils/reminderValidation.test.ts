import { isOverdue, sortReminders, validateReminderForm } from './reminderValidation';
import type { Reminder } from '../types/Reminder';

// Story_012: reminder form and list order.
function reminder(id: string, dueDate: string, createdAt = '2026-12-01T10:00:00Z'): Reminder {
  return { id, hiveId: undefined, hiveName: undefined, title: id, dueDate, createdByName: 'Demo', createdAt };
}

describe('validateReminderForm', () => {
  it('trims the title and keeps the target', () => {
    const result = validateReminderForm({ title: '  Check queen ', dueDate: '2026-12-08', hiveId: 'h1' });
    expect(result.input).toEqual({ title: 'Check queen', dueDate: '2026-12-08', hiveId: 'h1' });
  });

  it('accepts a date in the past and exactly 100 characters', () => {
    expect(validateReminderForm({ title: 'x'.repeat(100), dueDate: '2020-01-01', hiveId: undefined }).input).toBeDefined();
  });

  it('rejects a blank or too long title and an invalid date', () => {
    expect(validateReminderForm({ title: '   ', dueDate: '2026-12-08', hiveId: undefined }).errors.title).toBeDefined();
    expect(validateReminderForm({ title: 'x'.repeat(101), dueDate: '2026-12-08', hiveId: undefined }).errors.title).toBeDefined();
    const result = validateReminderForm({ title: 'Feed', dueDate: '2026-02-30', hiveId: undefined });
    expect(result.errors.dueDate).toBeDefined();
    expect(result.input).toBeUndefined();
  });
});

describe('isOverdue', () => {
  it('is overdue only before today', () => {
    expect(isOverdue(reminder('a', '2026-11-30'), '2026-12-01')).toBe(true);
    expect(isOverdue(reminder('a', '2026-12-01'), '2026-12-01')).toBe(false);
    expect(isOverdue(reminder('a', '2026-12-02'), '2026-12-01')).toBe(false);
  });
});

describe('sortReminders', () => {
  it('puts overdue first, then upcoming by date, then by creation time', () => {
    const sorted = sortReminders([
      reminder('next-week', '2026-12-08'),
      reminder('late', '2026-11-20'),
      reminder('today-2', '2026-12-01', '2026-12-01T11:00:00Z'),
      reminder('today-1', '2026-12-01', '2026-12-01T09:00:00Z'),
    ]);
    expect(sorted.map((r) => r.id)).toEqual(['late', 'today-1', 'today-2', 'next-week']);
  });
});
