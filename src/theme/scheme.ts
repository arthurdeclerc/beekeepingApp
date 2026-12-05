import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import { useAppearanceStore } from '../state/useAppearanceStore';
import type { ColorScheme } from '../types/Appearance';
import { resolveScheme } from '../utils/appearance';
import { darkColors, lightColors } from './theme';
import type { ColorPalette } from './theme';

const palettes: Record<ColorScheme, ColorPalette> = { light: lightColors, dark: darkColors };

function subscribeToSystemScheme(onChange: () => void): () => void {
  const subscription = Appearance.addChangeListener(onChange);
  return () => subscription.remove();
}

/**
 * The colour set to draw with now (Story_024): the Settings choice, or the phone's setting with System.
 * Re-renders when the phone (or browser) switches, so the app follows without a restart.
 * Not `useColorScheme`: on web it keeps a copy per component and re-subscribes on every render, so
 * components that re-render during the switch miss it and keep the old colours. Reading the current
 * value on every render (useSyncExternalStore) can't go stale.
 */
export function useActiveScheme(): ColorScheme {
  const preference = useAppearanceStore((state) => state.preference);
  const systemScheme = useSyncExternalStore(subscribeToSystemScheme, () => Appearance.getColorScheme());
  return resolveScheme(preference, systemScheme);
}

/** The active colours, for components that pass a colour as a prop (Text, Icon, Spinner). */
export function useColors(): ColorPalette {
  return palettes[useActiveScheme()];
}

/**
 * Builds a component's styles once per colour set and returns a hook that picks the active one.
 * Use in a `*.styles.ts`: `export const useStyles = themedStyles((colors) => StyleSheet.create({...}))`.
 * Both sheets are made up front, so switching costs nothing and no sheet is made per render.
 */
export function themedStyles<T>(create: (colors: ColorPalette) => T): () => T {
  const sheets: Record<ColorScheme, T> = { light: create(lightColors), dark: create(darkColors) };
  return function useThemedStyles(): T {
    return sheets[useActiveScheme()];
  };
}
