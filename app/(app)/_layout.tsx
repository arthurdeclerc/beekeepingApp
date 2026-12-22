import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Screen } from '../../src/components/primitives/Screen';
import { Spinner } from '../../src/components/primitives/Spinner';
import { fonts } from '../../src/theme/theme';
import { useColors } from '../../src/theme/scheme';

// Opening a screen directly (page refresh, deep link) still puts the apiary list underneath it,
// so the header always has a back button.
export const unstable_settings = { initialRouteName: 'index' };

export default function AppLayout() {
  const colors = useColors();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  // Wait for the stored session to load so a logged-in user doesn't see the login screen.
  if (!isInitialized) {
    return (
      <Screen scrollable={false}>
        <Spinner size="large" />
      </Screen>
    );
  }

  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        // Story_031: until a screen sets its own title (while loading, after an error), not its file path.
        title: 'HiveMind',
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        // Story_023: screen titles in the display face, flat on the background like the content.
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
