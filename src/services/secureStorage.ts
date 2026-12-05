import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Supabase stores the session (JWT access + refresh token) through this adapter.
// - Native: iOS Keychain / Android Keystore via expo-secure-store.
// - Web: AsyncStorage (browser storage); SecureStore does not exist there.
// SecureStore warns above ~2KB per value and a session is bigger, so we split it in chunks.
const CHUNK_SIZE = 1800;

/**
 * Where the chunks of the stored value live. Story_027: every save writes a new generation and only
 * then switches the pointer (`<key>.chunks` = "<generation>:<count>"), so an interrupted save or a read
 * during a save still finds the previous complete session. Generation 0 is the format from before
 * Story_027 (pointer "<count>", chunks `<key>.<i>`); it stays readable so an app update keeps users
 * logged in, and the next save moves it to the new format.
 */
interface ChunkPointer {
  generation: number;
  count: number;
}

const pointerKey = (key: string): string => `${key}.chunks`;
const chunkKey = (key: string, pointer: ChunkPointer, index: number): string =>
  pointer.generation === 0 ? `${key}.${index}` : `${key}.${pointer.generation}.${index}`;

/**
 * Parses the pointer: "<generation>:<count>" or the old "<count>". Anything else (missing or
 * damaged) counts as no stored value. Story_027.
 */
export function parseChunkPointer(raw: string | null): ChunkPointer | undefined {
  if (raw === null) return undefined;
  const parts = raw.split(':');
  const numbers = parts.map((part) => Number.parseInt(part, 10));
  if (numbers.some((value) => Number.isNaN(value) || value < 0)) return undefined;
  if (numbers.length === 1) return { generation: 0, count: numbers[0] };
  if (numbers.length === 2) return { generation: numbers[0], count: numbers[1] };
  return undefined;
}

async function readPointer(key: string): Promise<ChunkPointer | undefined> {
  return parseChunkPointer(await SecureStore.getItemAsync(pointerKey(key)));
}

async function deleteChunks(key: string, pointer: ChunkPointer): Promise<void> {
  for (let i = 0; i < pointer.count; i += 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, pointer, i));
  }
}

async function nativeGetItem(key: string): Promise<string | null> {
  const pointer = await readPointer(key);
  if (pointer === undefined || pointer.count === 0) return null;

  const parts: string[] = [];
  for (let i = 0; i < pointer.count; i += 1) {
    const part = await SecureStore.getItemAsync(chunkKey(key, pointer, i));
    if (part === null) return null; // corrupted entry: treat as logged out
    parts.push(part);
  }
  return parts.join('');
}

/** Story_027: new chunks first, then the pointer switch, then the old chunks go. */
async function nativeSetItem(key: string, value: string): Promise<void> {
  const previous = await readPointer(key);
  const next: ChunkPointer = {
    generation: (previous?.generation ?? 0) + 1,
    count: Math.ceil(value.length / CHUNK_SIZE),
  };
  for (let i = 0; i < next.count; i += 1) {
    await SecureStore.setItemAsync(chunkKey(key, next, i), value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
  }
  await SecureStore.setItemAsync(pointerKey(key), `${next.generation}:${next.count}`);
  // shortcut: if the app stops right here, the old chunks stay behind unused (a few KB); harmless.
  if (previous !== undefined) await deleteChunks(key, previous);
}

/** Pointer first, so an interrupted remove still reads as logged out. */
async function nativeRemoveItem(key: string): Promise<void> {
  const previous = await readPointer(key);
  await SecureStore.deleteItemAsync(pointerKey(key));
  if (previous !== undefined) await deleteChunks(key, previous);
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs native storage operations one at a time (Story_027). Without this, a read while the token
 * refresh saves the session could see the old chunks being deleted and read "no session", and two
 * saves could mix their chunks. A failed operation doesn't block the ones after it.
 */
function oneAtATime<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation, operation);
  queue = result.catch(() => undefined);
  return result;
}

// Static web export renders on a server (no window): there is no stored session to read there.
const isServerRender = Platform.OS === 'web' && typeof window === 'undefined';

export const sessionStorage = {
  getItem: (key: string): Promise<string | null> => {
    if (isServerRender) return Promise.resolve(null);
    return Platform.OS === 'web' ? AsyncStorage.getItem(key) : oneAtATime(() => nativeGetItem(key));
  },
  setItem: (key: string, value: string): Promise<void> => {
    if (isServerRender) return Promise.resolve();
    return Platform.OS === 'web' ? AsyncStorage.setItem(key, value) : oneAtATime(() => nativeSetItem(key, value));
  },
  removeItem: (key: string): Promise<void> => {
    if (isServerRender) return Promise.resolve();
    return Platform.OS === 'web' ? AsyncStorage.removeItem(key) : oneAtATime(() => nativeRemoveItem(key));
  },
};
