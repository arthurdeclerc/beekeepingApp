import { parseHiveMove } from './hiveService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_016: rows from hive_locations.
const row = {
  id: 'm1',
  from_apiary_name: 'Garden',
  to_apiary_name: 'Heather',
  moved_by_name: 'Demo',
  moved_at: '2026-08-01T10:00:00Z',
};

describe('parseHiveMove', () => {
  it('parses a move', () => {
    expect(parseHiveMove(row)).toEqual({
      id: 'm1',
      fromApiaryName: 'Garden',
      toApiaryName: 'Heather',
      movedByName: 'Demo',
      movedAt: '2026-08-01T10:00:00Z',
    });
  });

  it('shows a deleted mover as "Former member"', () => {
    expect(parseHiveMove({ ...row, moved_by_name: null }).movedByName).toBe('Former member');
  });

  it.each([
    ['not an object', null],
    ['no target name', { ...row, to_apiary_name: null }],
    ['a date that is not text', { ...row, moved_at: 5 }],
  ])('rejects %s', (_label, value) => {
    expect(() => parseHiveMove(value)).toThrow(ServiceError);
  });
});
