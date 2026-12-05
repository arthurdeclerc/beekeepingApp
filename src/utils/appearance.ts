import type { AppearancePreference, ColorScheme } from '../types/Appearance';

/** The choices in Settings, in the order they are shown, with their labels (Story_024). */
export const APPEARANCE_OPTIONS: { value: AppearancePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/**
 * Reads a stored appearance choice. Anything that is not a known choice (nothing stored yet, an old
 * or damaged value) means `system`, so the phone decides (Story_024 business rule: default is System).
 */
export function parseAppearancePreference(value: unknown): AppearancePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

/**
 * The colour set to draw with (Story_024): an in-app choice of Light or Dark always wins; with System
 * the phone's (or browser's) setting decides. The phone may report no setting (`null`, `undefined`,
 * 'unspecified'): then light, the app's original look.
 */
export function resolveScheme(preference: AppearancePreference, systemScheme: unknown): ColorScheme {
  if (preference !== 'system') return preference;
  return systemScheme === 'dark' ? 'dark' : 'light';
}
