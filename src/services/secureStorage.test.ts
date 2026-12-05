import * as SecureStore from 'expo-secure-store';
import { parseChunkPointer, sessionStorage } from './secureStorage';

// An in-memory SecureStore; `mockFailOn` makes one key's write throw, like the app stopping mid-save.
const mockStore = new Map<string, string>();
let mockFailOn: string | undefined;

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => {
    if (key === mockFailOn) return Promise.reject(new Error('app stopped'));
    mockStore.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string) => {
    mockStore.delete(key);
    return Promise.resolve();
  }),
}));

// Web path only; not used on native, but the module imports it.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = 'sb-test-auth-token';
const bigSession = (marker: string) => `${marker}:${'x'.repeat(4000)}`; // three chunks

beforeEach(() => {
  mockStore.clear();
  mockFailOn = undefined;
  jest.clearAllMocks();
});

// Story_027: the session must survive saves that are interrupted or overlap with reads.
describe('sessionStorage (native)', () => {
  it('reads back what it saved, over several chunks', async () => {
    await sessionStorage.setItem(KEY, bigSession('a'));
    expect(await sessionStorage.getItem(KEY)).toBe(bigSession('a'));
    expect(mockStore.get(`${KEY}.chunks`)).toBe('1:3');
  });

  it('keeps the previous session when a save stops before it completes (AC4)', async () => {
    await sessionStorage.setItem(KEY, bigSession('old'));
    mockFailOn = `${KEY}.chunks`; // the new chunks are written, the switch to them never happens
    await expect(sessionStorage.setItem(KEY, bigSession('new'))).rejects.toThrow('app stopped');
    expect(await sessionStorage.getItem(KEY)).toBe(bigSession('old'));
  });

  it('removes the old chunks after a save', async () => {
    await sessionStorage.setItem(KEY, bigSession('a'));
    await sessionStorage.setItem(KEY, bigSession('b'));
    expect([...mockStore.keys()].filter((key) => key.startsWith(`${KEY}.1.`))).toEqual([]);
    expect(await sessionStorage.getItem(KEY)).toBe(bigSession('b'));
  });

  it('never reads "no session" while a save is running', async () => {
    await sessionStorage.setItem(KEY, bigSession('old'));
    const saving = sessionStorage.setItem(KEY, bigSession('new'));
    const reading = sessionStorage.getItem(KEY);
    await saving;
    expect(await reading).toBe(bigSession('new'));
  });

  it('reads a session saved before Story_027 and moves it to the new format', async () => {
    mockStore.set(`${KEY}.chunks`, '2');
    mockStore.set(`${KEY}.0`, 'legacy-');
    mockStore.set(`${KEY}.1`, 'session');
    expect(await sessionStorage.getItem(KEY)).toBe('legacy-session');

    await sessionStorage.setItem(KEY, 'renewed');
    expect(mockStore.has(`${KEY}.0`)).toBe(false);
    expect(mockStore.has(`${KEY}.1`)).toBe(false);
    expect(await sessionStorage.getItem(KEY)).toBe('renewed');
  });

  it('logs out on remove, and a missing chunk reads as no session', async () => {
    await sessionStorage.setItem(KEY, bigSession('a'));
    await sessionStorage.removeItem(KEY);
    expect(await sessionStorage.getItem(KEY)).toBeNull();
    expect(mockStore.size).toBe(0);

    await sessionStorage.setItem(KEY, bigSession('b'));
    mockStore.delete(`${KEY}.1.1`); // generation 1 again after the remove
    expect(await sessionStorage.getItem(KEY)).toBeNull();
  });

  it('keeps working after a failed operation', async () => {
    jest.mocked(SecureStore.getItemAsync).mockRejectedValueOnce(new Error('keystore busy'));
    await expect(sessionStorage.getItem(KEY)).rejects.toThrow('keystore busy');
    await sessionStorage.setItem(KEY, 'next');
    expect(await sessionStorage.getItem(KEY)).toBe('next');
  });
});

describe('parseChunkPointer', () => {
  it('reads the new and the old format', () => {
    expect(parseChunkPointer('3:2')).toEqual({ generation: 3, count: 2 });
    expect(parseChunkPointer('2')).toEqual({ generation: 0, count: 2 });
  });

  it('treats missing or damaged pointers as nothing stored', () => {
    expect(parseChunkPointer(null)).toBeUndefined();
    expect(parseChunkPointer('abc')).toBeUndefined();
    expect(parseChunkPointer('1:2:3')).toBeUndefined();
    expect(parseChunkPointer('-1')).toBeUndefined();
  });
});
