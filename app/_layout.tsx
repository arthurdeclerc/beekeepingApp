import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppearanceStore } from '../src/state/useAppearanceStore';
import { useAuthStore } from '../src/state/useAuthStore';
import { useReminderStore } from '../src/state/useReminderStore';
import { useActiveScheme, useColors } from '../src/theme/scheme';
import { fonts } from '../src/theme/theme';

export default function RootLayout() {
  const initialize = useAuthStore((state) => state.initialize);
  const loadAppearance = useAppearanceStore((state) => state.load);
  const hasLoadedAppearance = useAppearanceStore((state) => state.hasLoaded);
  const setUpNotifications = useReminderStore((state) => state.setUpNotifications);
  const scheme = useActiveScheme();
  const colors = useColors();
  // Story_023: the app's two typefaces. If loading fails, the app still starts with the system font.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.body]: require('../assets/fonts/AtkinsonHyperlegible-Regular.ttf'),
    [fonts.bodyBold]: require('../assets/fonts/AtkinsonHyperlegible-Bold.ttf'),
    [fonts.display]: require('../assets/fonts/BricolageGrotesque-Bold.ttf'),
  });

  // Restore the stored session and keep the JWT refreshed for the app's lifetime.
  useEffect(() => initialize(), [initialize]);

  // Story_035: reminders planned in an earlier run also show while the app is open.
  useEffect(() => {
    void setUpNotifications();
  }, [setUpNotifications]);

  // Story_024: the appearance choice stored on this device.
  useEffect(() => {
    void loadAppearance();
  }, [loadAppearance]);

  // Story_024: the root view behind the screens (seen during screen transitions) follows the colour set.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  // Wait for the fonts and the appearance choice, so the first screen doesn't jump in font or colour.
  if (!hasLoadedAppearance || (!fontsLoaded && fontError === null)) return null;

  return (
    <SafeAreaProvider>
      {/* Dark icons on the light set, light icons on the dark set. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Slot />
    </SafeAreaProvider>
  );
}
