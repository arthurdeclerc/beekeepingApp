import { parseMember } from './memberService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_005: rows of apiary_members_overview().
describe('parseMember', () => {
  const row = { user_id: 'u1', name: 'Demo Beekeeper', role: 'owner', is_me: true };

  it('maps a valid row', () => {
    expect(parseMember(row)).toEqual({ userId: 'u1', name: 'Demo Beekeeper', role: 'owner', isMe: true });
    expect(parseMember({ ...row, role: 'read_only', is_me: false }).role).toBe('read_only');
  });

  it('rejects unknown roles and missing fields', () => {
    expect(() => parseMember({ ...row, role: 'guest' })).toThrow(ServiceError);
    expect(() => parseMember({ ...row, is_me: undefined })).toThrow(ServiceError);
    expect(() => parseMember(null)).toThrow(ServiceError);
  });
});
