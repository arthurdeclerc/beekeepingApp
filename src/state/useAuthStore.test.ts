import { useApiaryStore } from './useApiaryStore';
import { useAuthStore } from './useAuthStore';
import { logout, watchSession } from '../services/authService';
import { cancelAllReminderNotifications } from '../services/reminderNotifications';
import type { User } from '../types/User';

jest.mock('../services/supabaseClient', () => ({ supabase: {} }));
jest.mock('../services/authService', () => ({ logout: jest.fn(), watchSession: jest.fn() }));
jest.mock('../services/reminderNotifications', () => ({
  cancelAllReminderNotifications: jest.fn(() => Promise.resolve()),
}));

const user: User = { id: 'u1', email: 'bee@example.com', name: 'Bee', token: 't' };

function expectNothingLeft() {
  expect(useAuthStore.getState()).toMatchObject({ user: undefined, isAuthenticated: false, displayName: '' });
  expect(useApiaryStore.getState()).toMatchObject({ apiaries: [], hasLoaded: false });
  expect(cancelAllReminderNotifications).toHaveBeenCalled();
}

// Story_032: whatever way the session ends, nothing of the user stays for the next person.
describe('useAuthStore, end of the session', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ user, isAuthenticated: true, displayName: 'Bee' });
    useApiaryStore.setState({
      hasLoaded: true,
      apiaries: [{ id: 'a1', name: 'Heide', address: '', notes: '', role: 'owner', createdAt: '2026-12-01T10:00:00Z' }],
    });
  });

  it('clears everything on logout', async () => {
    await useAuthStore.getState().logout();
    expectNothingLeft();
  });

  it('clears everything on logout also when removing the session fails', async () => {
    jest.mocked(logout).mockRejectedValueOnce(new Error('storage'));
    await expect(useAuthStore.getState().logout()).rejects.toThrow('storage');
    expectNothingLeft();
  });

  it('clears everything when the server ends the session', () => {
    useAuthStore.getState().initialize();
    jest.mocked(watchSession).mock.calls[0][0](undefined);
    expectNothingLeft();
  });

  it('keeps everything when the session is renewed', () => {
    useAuthStore.getState().initialize();
    jest.mocked(watchSession).mock.calls[0][0]({ ...user, token: 'new' });
    expect(useAuthStore.getState().displayName).toBe('Bee');
    expect(useApiaryStore.getState().apiaries).toHaveLength(1);
    expect(cancelAllReminderNotifications).not.toHaveBeenCalled();
  });
});
