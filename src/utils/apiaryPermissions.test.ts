import { moveTargets } from './apiaryPermissions';
import type { Apiary, ApiaryRole } from '../types/Apiary';

// Story_016, BR-MOVE-001: only other apiaries where the user is contributor+.
const apiary = (id: string, role: ApiaryRole): Apiary => ({
  id, name: id, address: '', notes: '', role, createdAt: '2026-01-01T00:00:00Z',
});

describe('moveTargets', () => {
  it('lists the other apiaries where the user is contributor or higher', () => {
    const all = [
      apiary('here', 'owner'),
      apiary('mine', 'owner'),
      apiary('admin', 'administrator'),
      apiary('helper', 'contributor'),
      apiary('reader', 'read_only'),
    ];
    expect(moveTargets(all, 'here').map((a) => a.id)).toEqual(['mine', 'admin', 'helper']);
  });

  it('is empty when the user has no other apiary', () => {
    expect(moveTargets([apiary('here', 'owner')], 'here')).toEqual([]);
  });
});
