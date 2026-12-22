import { isStoredSessionExpired, logout, parseStoredUser, signUpFailureReason, watchSession } from './authService';
import { AuthRetryableFetchError } from '@supabase/supabase-js';
import { sessionStorage } from './secureStorage';
import { supabase } from './supabaseClient';

// The real client is not needed: only the auth events are faked.
jest.mock('./supabaseClient', () => ({
  SESSION_STORAGE_KEY: 'sb-test-auth-token',
  supabase: {
    auth: { onAuthStateChange: jest.fn(), startAutoRefresh: jest.fn(), stopAutoRefresh: jest.fn(), signOut: jest.fn() },
  },
}));
jest.mock('./secureStorage', () => ({ sessionStorage: { getItem: jest.fn(), removeItem: jest.fn() } }));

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

const storedSession = JSON.stringify({
  access_token: 'expired-token',
  refresh_token: 'refresh-token',
  expires_at: 1,
  user: { id: 'user-1', email: 'bee@example.com', user_metadata: { name: 'Bee' } },
});

// Story_027: the user of a session stored on the device.
describe('parseStoredUser', () => {
  it('reads the user of a stored session', () => {
    expect(parseStoredUser(storedSession)).toEqual({
      id: 'user-1',
      email: 'bee@example.com',
      name: 'Bee',
      token: 'expired-token',
    });
  });

  it('falls back to the email as name', () => {
    const session = JSON.stringify({ refresh_token: 'r', user: { id: 'u', email: 'a@b.c' } });
    expect(parseStoredUser(session)?.name).toBe('a@b.c');
  });

  it('returns undefined for nothing, damaged JSON, no refresh token or no user id', () => {
    expect(parseStoredUser(null)).toBeUndefined();
    expect(parseStoredUser('{not json')).toBeUndefined();
    expect(parseStoredUser(JSON.stringify({ user: { id: 'u' } }))).toBeUndefined();
    expect(parseStoredUser(JSON.stringify({ refresh_token: 'r', user: {} }))).toBeUndefined();
    expect(parseStoredUser(JSON.stringify({ refresh_token: 'r' }))).toBeUndefined();
  });
});

// Story_027: a start-up without network must not look like a logout.
describe('watchSession', () => {
  type AuthCallback = (event: string, session: unknown) => void;
  let emit: AuthCallback = () => undefined;
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    jest.mocked(supabase.auth.onAuthStateChange).mockImplementation((callback) => {
      // `as AuthCallback`: the test emits plain objects instead of full Supabase sessions.
      emit = callback as AuthCallback;
      return { data: { subscription: { id: 's', callback: () => undefined, unsubscribe: jest.fn() } } };
    });
  });

  it('keeps the stored user when the start-up session is missing (refresh failed offline)', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(storedSession);
    const onChange = jest.fn();
    const stop = watchSession(onChange);
    emit('INITIAL_SESSION', null);
    await flush();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ id: 'user-1' }));
    stop();
  });

  it('reports no user at start-up when nothing is stored', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(null);
    const onChange = jest.fn();
    const stop = watchSession(onChange);
    emit('INITIAL_SESSION', null);
    await flush();
    expect(onChange).toHaveBeenCalledWith(undefined);
    stop();
  });

  it('logs out on SIGNED_OUT, even with a session still stored', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(storedSession);
    const onChange = jest.fn();
    const stop = watchSession(onChange);
    emit('SIGNED_OUT', null);
    await flush();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(undefined);
    stop();
  });

  it('lets a later event win over the stored-user lookup', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(storedSession);
    const onChange = jest.fn();
    const stop = watchSession(onChange);
    emit('INITIAL_SESSION', null);
    emit('SIGNED_OUT', null);
    await flush();
    expect(onChange.mock.calls).toEqual([[undefined]]);
    stop();
  });
});

// Story_032: logging out always removes the session from the device.
describe('logout', () => {
  const validSession = JSON.stringify({ refresh_token: 'r', expires_at: Date.now() / 1000 + 3600 });

  beforeEach(() => jest.clearAllMocks());

  it('leaves the removal to supabase-js when the server accepts the logout', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(validSession);
    jest.mocked(supabase.auth.signOut).mockResolvedValue({ error: null });
    await logout();
    // Story_033: the user's other devices stay logged in.
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(sessionStorage.removeItem).not.toHaveBeenCalled();
  });

  it('removes the session and does not fail when the server cannot be reached', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(validSession);
    jest.mocked(supabase.auth.signOut).mockResolvedValue({ error: new AuthRetryableFetchError('offline', 0) });
    await expect(logout()).resolves.toBeUndefined();
    expect(sessionStorage.removeItem).toHaveBeenCalledWith('sb-test-auth-token');
  });

  it('removes an expired session without waiting for the server', async () => {
    jest.mocked(sessionStorage.getItem).mockResolvedValue(storedSession);
    await logout();
    expect(supabase.auth.signOut).not.toHaveBeenCalled();
    expect(sessionStorage.removeItem).toHaveBeenCalledWith('sb-test-auth-token');
  });

  it('counts nothing or a damaged value as not expired', () => {
    expect(isStoredSessionExpired(null)).toBe(false);
    expect(isStoredSessionExpired('{not json')).toBe(false);
    expect(isStoredSessionExpired('{}')).toBe(false);
  });
});
