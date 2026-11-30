import { parseHiveAction } from './hiveActionService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_008: rows from the hive_log function.
const row = {
  id: 'a1',
  type: 'note',
  action_date: '2026-11-30',
  note: 'Calm colony',
  details: {},
  author_name: 'Demo Beekeeper',
  created_at: '2026-11-30T10:00:00Z',
};

describe('parseHiveAction', () => {
  it('maps a valid row', () => {
    expect(parseHiveAction(row)).toEqual({
      id: 'a1',
      type: 'note',
      actionDate: '2026-11-30',
      note: 'Calm colony',
      authorName: 'Demo Beekeeper',
      createdAt: '2026-11-30T10:00:00Z',
    });
  });

  it('shows a deleted author as a former member', () => {
    expect(parseHiveAction({ ...row, author_name: null }).authorName).toBe('Former member');
  });

  it('rejects rows with an unknown type or missing fields', () => {
    expect(() => parseHiveAction({ ...row, type: 'feeding' })).toThrow(ServiceError);
    expect(() => parseHiveAction({ ...row, note: undefined })).toThrow(ServiceError);
    expect(() => parseHiveAction(null)).toThrow(ServiceError);
  });
});
