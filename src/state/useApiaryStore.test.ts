import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useApiaryStore } from './useApiaryStore';
import { deleteApiary, getApiaries } from '../services/apiaryService';
import { getApiaryReminders } from '../services/reminderService';
import { ServiceError } from '../services/serviceError';
import type { Apiary } from '../types/Apiary';
import type { Reminder } from '../types/Reminder';

const apiary: Apiary = {
  id: 'a1',
  name: 'Heide',
  address: '',
  notes: '',
  role: 'owner',
  createdAt: '2026-12-01T10:00:00Z',
};

jest.mock('../services/apiaryService', () => ({
  createApiary: jest.fn(() => Promise.resolve(apiary)),
  getApiaries: jest.fn(),
  deleteApiary: jest.fn(() => Promise.resolve()),
}));
jest.mock('../services/reminderService', () => ({ getApiaryReminders: jest.fn(() => Promise.resolve([])) }));
jest.mock('expo-notifications', () => ({ cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../services/memberService', () => ({ leaveApiary: jest.fn() }));

// Bug found during Story_011: a list reload that finished while creating already contained the
// new apiary, and createApiary added it a second time (it showed twice in the apiary switcher).
describe('useApiaryStore.createApiary', () => {
  it('does not add an apiary that is already in the list', async () => {
    useApiaryStore.setState({ apiaries: [apiary] });
    await useApiaryStore.getState().createApiary({ name: 'Heide', address: '', notes: '' });
    expect(useApiaryStore.getState().apiaries).toHaveLength(1);
  });

  it('adds a new apiary in name order', async () => {
    useApiaryStore.setState({ apiaries: [{ ...apiary, id: 'z', name: 'Zuid' }] });
    await useApiaryStore.getState().createApiary({ name: 'Heide', address: '', notes: '' });
    expect(useApiaryStore.getState().apiaries.map((item) => item.name)).toEqual(['Heide', 'Zuid']);
  });
});

// Story_007: after leaving, the apiary is no longer in the member's list.
describe('useApiaryStore.leaveApiary', () => {
  it('removes the apiary from the list', async () => {
    useApiaryStore.setState({ apiaries: [apiary, { ...apiary, id: 'z', name: 'Zuid' }] });
    await useApiaryStore.getState().leaveApiary('a1');
    expect(useApiaryStore.getState().apiaries.map((item) => item.id)).toEqual(['z']);
  });
});

// Story_031: screens show "not found" only after a successful load, so a network error must not
// count as one.
describe('useApiaryStore.loadApiaries', () => {
  beforeEach(() => useApiaryStore.getState().reset());

  it('stays "not loaded" with an error when loading fails, and recovers on the next try', async () => {
    jest.mocked(getApiaries).mockRejectedValueOnce(new ServiceError('network')).mockResolvedValueOnce([apiary]);

    await useApiaryStore.getState().loadApiaries();
    expect(useApiaryStore.getState()).toMatchObject({ hasLoaded: false, isLoading: false, apiaries: [] });
    expect(useApiaryStore.getState().error).toContain('No connection');

    await useApiaryStore.getState().loadApiaries();
    expect(useApiaryStore.getState()).toMatchObject({ hasLoaded: true, error: undefined, apiaries: [apiary] });
  });

  it('keeps the loaded list when a later reload fails', async () => {
    jest.mocked(getApiaries).mockResolvedValueOnce([apiary]).mockRejectedValueOnce(new ServiceError('network'));
    await useApiaryStore.getState().loadApiaries();
    await useApiaryStore.getState().loadApiaries();
    expect(useApiaryStore.getState()).toMatchObject({ hasLoaded: true, apiaries: [apiary] });
  });
});

// Story_036: an apiary the user no longer has must not notify on this phone any more.
describe('useApiaryStore, notifications of a removed apiary', () => {
  const SCHEDULED_KEY = 'hivemind.reminderNotifications';
  const planned = (notificationId: string) => ({ notificationId, title: 'Check', body: 'x', dueDate: '2026-12-30' });
  const reminder = (id: string, hiveId?: string): Reminder => ({
    id,
    hiveId,
    hiveName: undefined,
    title: 'Check',
    dueDate: '2026-12-30',
    createdByName: 'Bee',
    createdAt: '2026-12-22T10:00:00Z',
    doneByName: undefined,
    doneAt: undefined,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    useApiaryStore.setState({ apiaries: [apiary] });
    await AsyncStorage.setItem(
      SCHEDULED_KEY,
      JSON.stringify({ onApiary: planned('n1'), onHive: planned('n2'), elsewhere: planned('n3') }),
    );
    // `notPlanned`: created on another device, so this phone has no notification for it.
    jest
      .mocked(getApiaryReminders)
      .mockResolvedValue([reminder('onApiary'), reminder('onHive', 'h1'), reminder('notPlanned')]);
  });

  const stillPlanned = async () => Object.keys(JSON.parse((await AsyncStorage.getItem(SCHEDULED_KEY)) ?? '{}'));

  it.each(['deleteApiary', 'leaveApiary'] as const)('%s cancels only those of the apiary and its hives', async (action) => {
    await useApiaryStore.getState()[action]('a1');
    expect(getApiaryReminders).toHaveBeenCalledWith('a1');
    expect(jest.mocked(Notifications.cancelScheduledNotificationAsync).mock.calls).toEqual([['n1'], ['n2']]);
    expect(await stillPlanned()).toEqual(['elsewhere']);
  });

  it('keeps them when deleting fails', async () => {
    jest.mocked(deleteApiary).mockRejectedValueOnce(new ServiceError('network'));
    await expect(useApiaryStore.getState().deleteApiary('a1')).rejects.toThrow();
    expect(await stillPlanned()).toHaveLength(3);
    expect(useApiaryStore.getState().apiaries).toHaveLength(1);
  });

  it('still deletes when the reminders cannot be read', async () => {
    jest.mocked(getApiaryReminders).mockRejectedValueOnce(new ServiceError('network'));
    await useApiaryStore.getState().deleteApiary('a1');
    expect(useApiaryStore.getState().apiaries).toEqual([]);
  });
});
