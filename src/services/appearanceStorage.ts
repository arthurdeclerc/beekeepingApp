import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppearancePreference } from '../types/Appearance';
import { parseAppearancePreference } from '../utils/appearance';

// Per device, like the phone's own setting (OQ-029, Arthur 2026-12-05): not tied to the account.
const STORAGE_KEY = 'hivemind.appearance';

/**
 * The appearance choice stored on this device (Story_024). Never throws: if storage can't be read,
 * the app starts with System, which is also the default.
 */
export async function getStoredAppearance(): Promise<AppearancePreference> {
  try {
    return parseAppearancePreference(await AsyncStorage.getItem(STORAGE_KEY));
  } catch {
    return 'system';
  }
}

/** Remembers the appearance choice on this device across restarts (Story_024 AC2, AC3). */
export async function storeAppearance(preference: AppearancePreference): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, preference);
}
