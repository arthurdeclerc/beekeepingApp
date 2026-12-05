import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/state/useAuthStore';
import { fonts } from '../src/theme/theme';

export default function RootLayout() {
  const initialize = useAuthStore((state) => state.initialize);
  // Story_023: the app's two typefaces. If loading fails, the app still starts with the system font.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.body]: require('../assets/fonts/AtkinsonHyperlegible-Regular.ttf'),
    [fonts.bodyBold]: require('../assets/fonts/AtkinsonHyperlegible-Bold.ttf'),
    [fonts.display]: require('../assets/fonts/BricolageGrotesque-Bold.ttf'),
  });

  // Restore the stored session and keep the JWT refreshed for the app's lifetime.
  useEffect(() => initialize(), [initialize]);

  // Wait for the fonts so text doesn't jump from the system font to ours on the first screen.
  if (!fontsLoaded && fontError === null) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Slot />
    </SafeAreaProvider>
  );
}
