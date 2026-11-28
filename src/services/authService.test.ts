import { signUpFailureReason } from './authService';

// The real client is not needed to test the error mapping.
jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_001: map Supabase sign-up errors to reasons the screen can explain (AF-ACCOUNT-001).
describe('signUpFailureReason', () => {
  it('recognises a wrong registration code from the sign-up hook', () => {
    expect(signUpFailureReason({ code: 'unexpected_failure', message: 'invalid_registration_code' })).toBe(
      'invalid_registration_code',
    );
  });

  it('recognises an invalid display name from the sign-up hook', () => {
    expect(signUpFailureReason({ message: 'invalid_display_name' })).toBe('invalid_display_name');
  });

  it('maps a weak password', () => {
    expect(signUpFailureReason({ code: 'weak_password', message: 'Password should be at least 8' })).toBe(
      'weak_password',
    );
  });

  it('hides whether an email already exists', () => {
    expect(signUpFailureReason({ code: 'user_already_exists', message: 'User already registered' })).toBe(
      'signup_failed',
    );
    expect(signUpFailureReason({ code: 'email_exists', message: 'Email exists' })).toBe('signup_failed');
  });

  it('falls back to unknown', () => {
    expect(signUpFailureReason({ message: 'something else' })).toBe('unknown');
  });
});
