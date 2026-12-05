import { useEffect, useState } from 'react';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../../../src/state/useApiaryStore';
import { useHiveStore } from '../../../../../../src/state/useHiveStore';
import { useReminderStore } from '../../../../../../src/state/useReminderStore';
import { Alert } from '../../../../../../src/components/Alert';
import { StyledButton } from '../../../../../../src/components/StyledButton';
import { ToggleChip } from '../../../../../../src/components/ToggleChip';
import { EmptyState } from '../../../../../../src/components/primitives/EmptyState';
import { Row } from '../../../../../../src/components/primitives/Row';
import { Screen } from '../../../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../../src/components/primitives/Text';
import { ServiceError } from '../../../../../../src/services/serviceError';
import { canAddHives, moveTargets } from '../../../../../../src/utils/apiaryPermissions';
import { messageForError } from '../../../../../../src/utils/errorMessages';
import { useColors } from '../../../../../../src/theme/scheme';

/**
 * Story_016: move a hive to another apiary where the user is contributor+ (BR-MOVE-001). The log,
 * harvests and reminders follow the hive (BR-MOVE-003, OQ-021); the server rejects a name that the
 * target already uses, shown as "Rename the hive first" (BR-MOVE-002, AC3).
 */
export default function MoveHiveScreen() {
  const colors = useColors();
  const { id, hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const hives = useHiveStore((state) => (id === undefined ? undefined : state.hivesByApiary[id]));
  const loadHives = useHiveStore((state) => state.loadHives);
  const moveHive = useHiveStore((state) => state.moveHive);
  const loadReminders = useReminderStore((state) => state.loadReminders);
  const [target, setTarget] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!hasLoaded) void loadApiaries();
  }, [hasLoaded, loadApiaries]);

  useEffect(() => {
    if (id !== undefined && hives === undefined) void loadHives(id);
  }, [id, hives, loadHives]);

  const apiary = apiaries.find((candidate) => candidate.id === id);
  const hive = hives?.find((candidate) => candidate.id === hiveId);

  if (!hasLoaded || hives === undefined) {
    return (
      <Screen padding="lg">
        <Skeleton height={120} borderRadius={12} />
      </Screen>
    );
  }

  const targets = apiary === undefined ? [] : moveTargets(apiaries, apiary.id);

  if (apiary === undefined || hive === undefined || !canAddHives(apiary.role) || targets.length === 0) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="You can't move this hive"
          description="Moving needs contributor rights or more here and in another apiary."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const handleMove = async () => {
    if (target === undefined) {
      setError('Choose the apiary to move the hive to.');
      return;
    }
    setError(undefined);
    setIsSaving(true);
    try {
      await moveHive(apiary.id, hive.id, target);
      // The hive's reminders now show under the target apiary, not under this one.
      void loadReminders(apiary.id);
      // The old hive screens point to an apiary the hive left: start again from the home screen.
      router.dismissAll();
      router.push({ pathname: '/apiary/[id]/hive/[hiveId]', params: { id: target, hiveId: hive.id } });
    } catch (moveError) {
      setError(
        moveError instanceof ServiceError && moveError.reason === 'duplicate'
          ? 'The other apiary already has a hive with this name. Rename the hive first.'
          : messageForError(moveError),
      );
      setIsSaving(false);
    }
  };

  return (
    <Screen padding="lg">
      <RouterStack.Screen options={{ title: 'Move hive' }} />
      <Stack gap="md">
        <Text color={colors.textMuted}>
          {hive.name} moves with its log, harvests and reminders. Members of {apiary.name} who are not in the other
          apiary will no longer see it.
        </Text>
        <Text weight="medium">Move to</Text>
        <Row gap="sm" wrap>
          {targets.map((option) => (
            <ToggleChip
              key={option.id}
              label={option.name}
              isActive={option.id === target}
              disabled={isSaving}
              onPress={() => setTarget(option.id)}
              role="radio"
              testID={`move-target-${option.name}`}
            />
          ))}
        </Row>
        {error !== undefined && (
          <Alert testID="move-error">
            <Text size="sm" color={colors.danger}>{error}</Text>
          </Alert>
        )}
        <StyledButton label="Move hive" onPress={() => void handleMove()} isLoading={isSaving} testID="move-hive-confirm" />
      </Stack>
    </Screen>
  );
}
