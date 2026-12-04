import { parseHoneyHarvest } from './honeyHarvestService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_017: rows from hive_harvests.
const row = {
  id: 'h1',
  harvest_date: '2026-06-01',
  kg: 18.5,
  honey_type: 'summer',
  lot_number: '2026-01',
  author_name: 'Demo',
  created_at: '2026-06-01T10:00:00Z',
  can_manage: true,
  kg_used: 0,
  harvested_in: null,
};

describe('parseHoneyHarvest', () => {
  it('parses a harvest as a log entry', () => {
    expect(parseHoneyHarvest(row)).toEqual({
      type: 'honey_harvest',
      id: 'h1',
      harvestDate: '2026-06-01',
      kg: 18.5,
      honeyType: 'summer',
      lotNumber: '2026-01',
      authorName: 'Demo',
      createdAt: '2026-06-01T10:00:00Z',
      canManage: true,
      kgUsed: 0,
      harvestedIn: undefined,
    });
  });

  it('keeps the original apiary of a harvest on a moved hive (Story_016)', () => {
    expect(parseHoneyHarvest({ ...row, harvested_in: 'Garden' }).harvestedIn).toBe('Garden');
  });

  it('shows a deleted author as "Former member"', () => {
    expect(parseHoneyHarvest({ ...row, author_name: null }).authorName).toBe('Former member');
  });

  it('rejects rows with a wrong shape', () => {
    expect(() => parseHoneyHarvest(null)).toThrow(ServiceError);
    expect(() => parseHoneyHarvest({ ...row, honey_type: 'acacia' })).toThrow(ServiceError);
    expect(() => parseHoneyHarvest({ ...row, kg: '18.5' })).toThrow(ServiceError);
    expect(() => parseHoneyHarvest({ ...row, kg_used: undefined })).toThrow(ServiceError);
    expect(() => parseHoneyHarvest({ ...row, harvested_in: 3 })).toThrow(ServiceError);
  });
});
