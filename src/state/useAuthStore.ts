import { create } from 'zustand';
import { useApiaryStore } from './useApiaryStore';
import { useHiveStore } from './useHiveStore';
import { useHiveActionStore } from './useHiveActionStore';
import { useInvitationStore } from './useInvitationStore';
import { useMemberStore } from './useMemberStore';
import { useReminderStore } from './useReminderStore';
import { useHoneyHarvestStore } from './useHoneyHarvestStore';
import { useJarSizeStore } from './useJarSizeStore';
import { useJarringStore } from './useJarringStore';
import {
  login as loginService,
  logout as logoutService,
  signUp as signUpService,
  watchSession,
} from '../services/authService';
import { cancelAllReminderNotifications } from '../services/reminderNotifications';
import { getMyDisplayName, updateMyDisplayName } from '../services/profileService';
import { nameOrEmail } from '../utils/displayName';
import type { Credentials, RegistrationInput } from '../types/Auth';
import type { User } from '../types/User';

interface AuthState {
  user: User | undefined;
  isAuthenticated: boolean;
  // false until the stored session has been read, so we don't flash the login screen.
  isInitialized: boolean;
  isLoading: boolean;
  // The user's own display name from `profiles`; '' when not set yet (Story_002).
  displayName: string;
  initialize: () => () => void;
  signUp: (input: RegistrationInput) => Promise<void>;
  login: (credentials: Credentials) => Promise<void>;
  logout: () => Promise<void>;
  loadDisplayName: () => Promise<void>;
  saveDisplayName: (displayName: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: undefined,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  displayName: '',
  initialize: () =>
    watchSession((user) => {
      if (user === undefined) {
        useApiaryStore.getState().reset();
        useHiveStore.getState().reset();
        useHiveActionStore.getState().reset();
        useInvitationStore.getState().reset();
        useMemberStore.getState().reset();
        useReminderStore.getState().reset();
        useHoneyHarvestStore.getState().reset();
        useJarSizeStore.getState().reset();
        useJarringStore.getState().reset();
      }
      set({ user, isAuthenticated: user !== undefined, isInitialized: true });
    }),
  // Story_001: create the account; on success the user is logged in like after login().
  signUp: async (input) => {
    set({ isLoading: true });
    try {
      const user = await signUpService(input);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  login: async (credentials) => {
    set({ isLoading: true });
    try {
      const user = await loginService(credentials);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  logout: async () => {
    await logoutService();
    // Story_021: the next person on this phone must not get this user's reminder notifications.
    await cancelAllReminderNotifications().catch(() => undefined);
    useApiaryStore.getState().reset();
    useHiveStore.getState().reset();
    useHiveActionStore.getState().reset();
    useInvitationStore.getState().reset();
    useMemberStore.getState().reset();
    useReminderStore.getState().reset();
    useHoneyHarvestStore.getState().reset();
    useJarSizeStore.getState().reset();
    useJarringStore.getState().reset();
    set({ user: undefined, isAuthenticated: false, displayName: '' });
  },
  // Story_002: read the signed-in user's display name; errors reach the caller.
  loadDisplayName: async () => {
    const { user } = get();
    if (user === undefined) return;
    set({ displayName: await getMyDisplayName(user.id) });
  },
  // Story_002: save the display name and keep user.name (name or email, DEC-005) in step.
  saveDisplayName: async (displayName) => {
    const { user } = get();
    if (user === undefined) return;
    const saved = await updateMyDisplayName(user.id, displayName);
    set({ displayName: saved, user: { ...user, name: nameOrEmail(saved, user.email) } });
  },
}));
