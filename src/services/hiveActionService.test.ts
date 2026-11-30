import { parseActionDetails, parseHiveAction, toDetailsColumn } from './hiveActionService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_008 / Story_009: rows from the hive_log function.
const row = {
  id: 'a1',
  type: 'note',
  action_date: '2026-11-30',
  note: 'Calm colony',
  details: {},
  author_name: 'Demo Beekeeper',
  created_at: '2026-11-30T10:00:00Z',
  can_manage: true,
};

describe('parseHiveAction', () => {
  it('maps a valid note row', () => {
    expect(parseHiveAction(row)).toEqual({
      id: 'a1',
      type: 'note',
      actionDate: '2026-11-30',
      note: 'Calm colony',
      authorName: 'Demo Beekeeper',
      createdAt: '2026-11-30T10:00:00Z',
      canManage: true,
    });
  });

  it('shows a deleted author as a former member', () => {
    expect(parseHiveAction({ ...row, author_name: null }).authorName).toBe('Former member');
  });

  it('rejects rows with an unknown type or missing fields', () => {
    expect(() => parseHiveAction({ ...row, type: 'swarm' })).toThrow(ServiceError);
    expect(() => parseHiveAction({ ...row, note: undefined })).toThrow(ServiceError);
    expect(() => parseHiveAction(null)).toThrow(ServiceError);
    expect(() => parseHiveAction({ ...row, can_manage: undefined })).toThrow(ServiceError);
  });
});

describe('parseActionDetails', () => {
  it('maps each type from snake_case', () => {
    expect(parseActionDetails('varroa_treatment', { product: 'Apivar', dose: '2 strips' })).toEqual({
      type: 'varroa_treatment',
      details: { product: 'Apivar', dose: '2 strips' },
    });
    expect(parseActionDetails('feeding', { feed_type: 'sugar_syrup', amount: 2.5, unit: 'l' })).toEqual({
      type: 'feeding',
      details: { feedType: 'sugar_syrup', amount: 2.5, unit: 'l' },
    });
    expect(parseActionDetails('super_change', { direction: 'added', count: 2 })).toEqual({
      type: 'super_change',
      details: { direction: 'added', count: 2 },
    });
    expect(parseActionDetails('inspection', { queen_seen: true, brood_seen: false, temperament: 'calm' })).toEqual({
      type: 'inspection',
      details: { isQueenSeen: true, isBroodSeen: false, temperament: 'calm' },
    });
  });

  it('rejects details that do not match the type', () => {
    expect(() => parseActionDetails('feeding', { feed_type: 'beer', amount: 2, unit: 'l' })).toThrow(ServiceError);
    expect(() => parseActionDetails('feeding', { feed_type: 'honey', amount: '2', unit: 'l' })).toThrow(ServiceError);
    expect(() => parseActionDetails('inspection', { queen_seen: 'yes', brood_seen: true, temperament: 'calm' })).toThrow(
      ServiceError,
    );
    expect(() => parseActionDetails('varroa_treatment', null)).toThrow(ServiceError);
  });
});

describe('toDetailsColumn', () => {
  it('writes the snake_case keys the database checks', () => {
    expect(toDetailsColumn({ type: 'note' })).toEqual({});
    expect(toDetailsColumn({ type: 'varroa_treatment', details: { product: ' Apivar ', dose: '2 strips' } })).toEqual({
      product: 'Apivar',
      dose: '2 strips',
    });
    expect(toDetailsColumn({ type: 'feeding', details: { feedType: 'fondant', amount: 1.5, unit: 'kg' } })).toEqual({
      feed_type: 'fondant',
      amount: 1.5,
      unit: 'kg',
    });
    expect(
      toDetailsColumn({ type: 'inspection', details: { isQueenSeen: false, isBroodSeen: true, temperament: 'nervous' } }),
    ).toEqual({ queen_seen: false, brood_seen: true, temperament: 'nervous' });
  });
});
