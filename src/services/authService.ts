import { AppState } from 'react-native';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { Session } from '@supabase/supabase-js';
import { sessionStorage } from './secureStorage';
import { SESSION_STORAGE_KEY, supabase } from './supabaseClient';
import type { AuthFailureReason, Credentials, RegistrationInput } from '../types/Auth';
import type { User } from '../types/User';

export class AuthFailure extends Error {
  readonly reason: AuthFailureReason;

  constructor(reason: AuthFailureReason) {
    // Never include server details or the credentials in the message.
    super(reason);
    this.name = 'AuthFailure';
    this.reason = reason;
  }
}

function buildUser(id: string, email: string, metadataName: unknown, token: string): User {
  return { id, email, name: typeof metadataName === 'string' && metadataName !== '' ? metadataName : email, token };
}

function toUser(session: Session): User {
  const { user, access_token } = session;
  return buildUser(user.id, user.email ?? '', user.user_metadata['name'], access_token);
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/**
 * Story_027: the user of a session as it is stored on the device (JSON written by supabase-js), or
 * undefined when nothing usable is stored. A session counts only with a refresh token and a user id:
 * without a refresh token it can never be renewed. Never throws: a damaged value means "no session".
 */
export function parseStoredUser(raw: string | null): User | undefined {
  if (raw === null) return undefined;
  let session: unknown;
  try {
    session = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isRecord(session) || typeof session.refresh_token !== 'string' || session.refresh_token === '') return undefined;
  const { user, access_token } = session;
  if (!isRecord(user) || typeof user.id !== 'string' || user.id === '') return undefined;
  const metadata = isRecord(user.user_metadata) ? user.user_metadata : {};
  return buildUser(
    user.id,
    typeof user.email === 'string' ? user.email : '',
    metadata['name'],
    typeof access_token === 'string' ? access_token : '',
  );
}

async function storedUser(): Promise<User | undefined> {
  try {
    return parseStoredUser(await sessionStorage.getItem(SESSION_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

export async function login({ email, password }: Credentials): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error !== null) {
    if (isAuthRetryableFetchError(error)) throw new AuthFailure('network');
    if (error.code === 'invalid_credentials') throw new AuthFailure('invalid_credentials');
    throw new AuthFailure('unknown');
  }
  return toUser(data.session);
}

/**
 * Turns a Supabase sign-up error into a reason the screen can explain (Story_001).
 * The hook (migration 004) rejects with the message `invalid_registration_code` or
 * `invalid_display_name`. An existing email becomes the generic `signup_failed`, so the
 * screen never confirms that an account exists (AF-ACCOUNT-001).
 */
export function signUpFailureReason(error: { code?: string; message: string }): AuthFailureReason {
  if (error.message.includes('invalid_registration_code')) return 'invalid_registration_code';
  if (error.message.includes('invalid_display_name')) return 'invalid_display_name';
  if (error.code === 'weak_password') return 'weak_password';
  if (error.code === 'user_already_exists' || error.code === 'email_exists') return 'signup_failed';
  return 'unknown';
}

/**
 * Creates an account and logs the new user in (Story_001, BR-ACCOUNT-001/002, DEC-005).
 * The display name and the registration code travel as sign-up metadata; the server
 * hook checks both and a trigger removes the code before the user is stored.
 * Throws AuthFailure when the server rejects the sign-up or no session comes back.
 */
export async function signUp({
  email,
  password,
  displayName,
  registrationCode,
}: RegistrationInput): Promise<User> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { name: displayName.trim(), registration_code: registrationCode.trim() } },
  });

  if (error !== null) {
    if (isAuthRetryableFetchError(error)) throw new AuthFailure('network');
    throw new AuthFailure(signUpFailureReason(error));
  }
  // No session means "Confirm email" is still on in Supabase; the app requires it off (ADR002).
  if (data.session === null) throw new AuthFailure('unknown');
  return toUser(data.session);
}

/** Whether the access token in a stored session (JSON written by supabase-js) has expired. Story_032. */
export function isStoredSessionExpired(raw: string | null): boolean {
  if (raw === null) return false;
  try {
    const session: unknown = JSON.parse(raw);
    return isRecord(session) && typeof session.expires_at === 'number' && session.expires_at * 1000 <= Date.now();
  } catch {
    return false;
  }
}

/**
 * Ends the session on the server and removes it from this device. Story_032: the device part always
 * happens, also when the server can't be reached. Story_033: only this device's session ends
 * (scope `local`); by default supabase-js ends the user's sessions on every device.
 *
 * The app renews the token while it is open, so an expired one means there is no network. The server
 * is then skipped: supabase-js would first try to renew it for up to 30 seconds and then keep the
 * session stored, so the user would still be logged in.
 */
export async function logout(): Promise<void> {
  if (!isStoredSessionExpired(await sessionStorage.getItem(SESSION_STORAGE_KEY))) {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error === null) return;
  }
  await sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

/**
 * Fires once with the stored session (or undefined) and again on every login, logout, token refresh
 * and expiry. Returns a cleanup function.
 *
 * Story_027: after a while unused the access token has expired, and supabase-js reports the start-up
 * session as missing when renewing it fails, e.g. without network at the hive, although the session is
 * still stored. Then the stored user is used, so the app doesn't drop to the login screen; supabase-js
 * renews the token once the network is back. Only a real logout (SIGNED_OUT: the user's own, or the
 * server refusing the refresh token) ends the session.
 */
export function watchSession(onChange: (user: User | undefined) => void): () => void {
  // A later event wins over a stored-user lookup that is still running.
  let eventNumber = 0;
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    // Keep this synchronous: calling Supabase from inside the callback can deadlock.
    eventNumber += 1;
    if (event === 'INITIAL_SESSION' && session === null) {
      const thisEvent = eventNumber;
      void storedUser().then((user) => {
        if (thisEvent === eventNumber) onChange(user);
      });
      return;
    }
    onChange(session === null ? undefined : toUser(session));
  });

  // Only refresh the JWT while the app is in the foreground.
  const appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });
  void supabase.auth.startAutoRefresh();

  return () => {
    data.subscription.unsubscribe();
    appStateSubscription.remove();
    void supabase.auth.stopAutoRefresh();
  };
}
