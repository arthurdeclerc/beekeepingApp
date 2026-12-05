import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack as RouterStack, router } from 'expo-router';
import { useApiaryStore } from '../../src/state/useApiaryStore';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useInvitationStore } from '../../src/state/useInvitationStore';
import { ApiaryCard } from '../../src/components/ApiaryCard';
import { FloatingActionButton } from '../../src/components/FloatingActionButton';
import { InvitationCard } from '../../src/components/InvitationCard';
import { Alert } from '../../src/components/Alert';
import { IconButton } from '../../src/components/IconButton';
import { StyledButton } from '../../src/components/StyledButton';
import { EmptyState } from '../../src/components/primitives/EmptyState';
import { Screen } from '../../src/components/primitives/Screen';
import { Skeleton } from '../../src/components/primitives/Skeleton';
import { Row } from '../../src/components/primitives/Row';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { useColors } from '../../src/theme/scheme';
import { layout } from '../../src/components/layout.styles';

export default function ApiariesScreen() {
  const colors = useColors();
  const { apiaries, hasLoaded, isLoading, error, loadApiaries } = useApiaryStore();
  const logout = useAuthStore((state) => state.logout);
  const { myInvitations, loadMine, accept, decline } = useInvitationStore();

  // Story_004: invitations are loaded with the list, so they show right after login.
  useEffect(() => {
    void loadApiaries();
    void loadMine();
  }, [loadApiaries, loadMine]);

  const refresh = () => {
    void loadApiaries();
    void loadMine();
  };

  const openNewApiary = () => router.push('/apiary/new');

  return (
    <View style={layout.fill}>
      <RouterStack.Screen
        options={{
          title: 'My apiaries',
          headerRight: () => (
            <Row gap="sm">
              {/* Story_020: the honey inventory, with "Jar honey" (Story_019) on it. */}
              <IconButton
                icon="flask-outline"
                label="Honey"
                onPress={() => router.push('/honey')}
                testID="honey-button"
              />
              <IconButton
                icon="settings-outline"
                label="Settings"
                onPress={() => router.push('/settings')}
                testID="settings-button"
              />
              <IconButton
                icon="log-out-outline"
                label="Log out"
                onPress={() => void logout()}
                testID="logout-button"
              />
            </Row>
          ),
        }}
      />
      <Screen padding="lg" refreshing={isLoading && hasLoaded} onRefresh={refresh}>
        <Stack gap="md">
          {myInvitations.length > 0 && (
            <Stack gap="sm" testID="invitations-block">
              <Text size="lg" weight="bold">Invitations</Text>
              {myInvitations.map((invitation) => (
                <InvitationCard
                  key={invitation.id}
                  invitation={invitation}
                  onAccept={() => accept(invitation.id)}
                  onDecline={() => decline(invitation.id)}
                />
              ))}
            </Stack>
          )}

          {!hasLoaded && (
            <Stack gap="md" testID="apiaries-loading">
              <Skeleton height={76} borderRadius={12} />
              <Skeleton height={76} borderRadius={12} />
              <Skeleton height={76} borderRadius={12} />
            </Stack>
          )}

          {hasLoaded && error !== undefined && (
            <Stack gap="md">
              <Alert testID="apiaries-error">
                <Text size="sm" color={colors.danger}>{error}</Text>
              </Alert>
              <StyledButton label="Try again" variant="secondary" onPress={() => void loadApiaries()} />
            </Stack>
          )}

          {hasLoaded && error === undefined && apiaries.length === 0 && (
            <EmptyState
              title="No apiaries yet"
              description="Create your first apiary to start adding hives."
              action={
                <StyledButton label="Create apiary" onPress={openNewApiary} testID="empty-create-button" />
              }
            />
          )}

          {apiaries.map((apiary) => (
            <ApiaryCard
              key={apiary.id}
              apiary={apiary}
              onPress={() => router.push({ pathname: '/apiary/[id]', params: { id: apiary.id } })}
            />
          ))}

          {apiaries.length > 0 && <View style={layout.fabSpacer} />}
        </Stack>
      </Screen>
      <FloatingActionButton label="New apiary" onPress={openNewApiary} testID="new-apiary-button" />
    </View>
  );
}
