import { parseInvitation } from './invitationService';
import { ServiceError } from './serviceError';
import { validateInviteEmail } from '../utils/invitationValidation';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_003: invitation rows and the invite form.
const row = {
  id: 'i1',
  apiary_id: 'a1',
  email: 'new.beekeeper@example.com',
  role: 'contributor',
  status: 'pending',
  created_at: '2026-12-01T10:00:00Z',
};

describe('parseInvitation', () => {
  it('maps a valid row', () => {
    expect(parseInvitation(row)).toEqual({
      id: 'i1',
      apiaryId: 'a1',
      email: 'new.beekeeper@example.com',
      role: 'contributor',
      status: 'pending',
      createdAt: '2026-12-01T10:00:00Z',
    });
  });

  it('rejects the owner role and unknown statuses', () => {
    expect(() => parseInvitation({ ...row, role: 'owner' })).toThrow(ServiceError);
    expect(() => parseInvitation({ ...row, status: 'expired' })).toThrow(ServiceError);
    expect(() => parseInvitation(null)).toThrow(ServiceError);
  });
});

describe('validateInviteEmail', () => {
  it('accepts an email, also with spaces or capitals', () => {
    expect(validateInviteEmail(' New.Beekeeper@Example.com ')).toBeUndefined();
  });

  it('rejects text that is not an email', () => {
    expect(validateInviteEmail('')).toBeDefined();
    expect(validateInviteEmail('beekeeper')).toBeDefined();
    expect(validateInviteEmail('a@b')).toBeDefined();
  });
});
