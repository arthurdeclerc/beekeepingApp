import { moveTargets, ROLE_EXPLANATIONS } from './apiaryPermissions';
import { INVITABLE_ROLES } from './invitationValidation';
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

// Story_028: every role the owner can pick has its own explanation.
describe('ROLE_EXPLANATIONS', () => {
  it('explains every invitable role with its own text', () => {
    const texts = INVITABLE_ROLES.map((role) => ROLE_EXPLANATIONS[role]);
    texts.forEach((text) => expect(text.length).toBeGreaterThan(0));
    expect(new Set(texts).size).toBe(INVITABLE_ROLES.length);
  });
});
