import { useEffect } from 'react';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../../../src/state/useApiaryStore';
import { useHiveActionStore } from '../../../../../../src/state/useHiveActionStore';
import { useHiveStore } from '../../../../../../src/state/useHiveStore';
import { useReminderStore } from '../../../../../../src/state/useReminderStore';
import { HiveActionCard } from '../../../../../../src/components/HiveActionCard';
import { HiveCard } from '../../../../../../src/components/HiveCard';
import { ReminderList } from '../../../../../../src/components/ReminderList';
import { StyledButton } from '../../../../../../src/components/StyledButton';
import { EmptyState } from '../../../../../../src/components/primitives/EmptyState';
import { Screen } from '../../../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../../src/components/primitives/Text';
import { canAddHives, canLogActions, canManageReminders } from '../../../../../../src/utils/apiaryPermissions';
import { colors } from '../../../../../../src/theme/theme';

/** Story_008: a hive with its log, newest first. Every member can read; contributor+ can add. */
export default function HiveDetailScreen() {
  const { id, hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const hives = useHiveStore((state) => (id === undefined ? undefined : state.hivesByApiary[id]));
  const loadHives = useHiveStore((state) => state.loadHives);
  const log = useHiveActionStore((state) => (hiveId === undefined ? undefined : state.logByHive[hiveId]));
  const logError = useHiveActionStore((state) => state.error);
  const loadLog = useHiveActionStore((state) => state.loadLog);
  const apiaryReminders = useReminderStore((state) => (id === undefined ? undefined : state.remindersByApiary[id]));
  const loadReminders = useReminderStore((state) => state.loadReminders);
  const completeReminder = useReminderStore((state) => state.completeReminder);
  const deleteReminder = useReminderStore((state) => state.deleteReminder);

  useEffect(() => {
    if (!hasLoaded) void loadApiaries();
  }, [hasLoaded, loadApiaries]);

  useEffect(() => {
    if (id !== undefined && hives === undefined) void loadHives(id);
  }, [id, hives, loadHives]);

  // Reload every time the screen opens, so entries from other members show up.
  useEffect(() => {
    if (hiveId !== undefined) void loadLog(hiveId);
  }, [hiveId, loadLog]);

  // Story_012: this hive's reminders come from the apiary list (one query per apiary).
  useEffect(() => {
    if (id !== undefined) void loadReminders(id);
  }, [id, loadReminders]);

  const apiary = apiaries.find((candidate) => candidate.id === id);
  const hive = hives?.find((candidate) => candidate.id === hiveId);

  if (!hasLoaded || hives === undefined) {
    return (
      <Screen padding="lg">
        <Skeleton height={120} borderRadius={12} />
      </Screen>
    );
  }

  if (apiary === undefined || hive === undefined) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="Hive not found"
          description="It does not exist, or you no longer have access."
          action={<StyledButton label="Back to my apiaries" onPress={() => router.replace('/')} />}
        />
      </Screen>
    );
  }

  const params = { id: apiary.id, hiveId: hive.id };
  const reminders = apiaryReminders?.filter((reminder) => reminder.hiveId === hive.id) ?? [];

  return (
    <Screen padding="lg" refreshing={false} onRefresh={() => void loadLog(hive.id)}>
      <RouterStack.Screen options={{ title: hive.name }} />
      <Stack gap="md">
        <HiveCard hive={hive} />

        {canAddHives(apiary.role) && (
          <StyledButton
            label="Edit hive"
            variant="secondary"
            onPress={() => router.push({ pathname: '/apiary/[id]/hive/[hiveId]/edit', params })}
            testID="edit-hive-button"
          />
        )}

        {reminders.length > 0 && <Text size="lg" weight="bold">Reminders</Text>}
        <ReminderList
          reminders={reminders}
          canManage={canManageReminders(apiary.role)}
          onComplete={(reminder) => completeReminder(apiary.id, reminder.id)}
          onDelete={(reminder) => deleteReminder(apiary.id, reminder.id)}
        />
        {canManageReminders(apiary.role) && (
          <StyledButton
            label="Add reminder"
            variant="secondary"
            onPress={() => router.push({ pathname: '/apiary/[id]/reminder/new', params: { id: apiary.id, hiveId: hive.id } })}
            testID="add-hive-reminder-button"
          />
        )}

        <Text size="lg" weight="bold">Log</Text>

        {canLogActions(apiary.role) && (
          <StyledButton
            label="Add entry"
            onPress={() => router.push({ pathname: '/apiary/[id]/hive/[hiveId]/log/new', params })}
            testID="add-entry-button"
          />
        )}

        {log === undefined && logError === undefined && <Skeleton height={76} borderRadius={12} />}
        {log === undefined && logError !== undefined && (
          <Text size="sm" color={colors.danger}>{logError}</Text>
        )}
        {log?.length === 0 && (
          <EmptyState title="No entries yet" description="Notes, treatments, feedings and inspections will show up here." />
        )}
        {log?.map((action) => (
          <HiveActionCard
            key={action.id}
            action={action}
            onPress={
              action.canManage
                ? () =>
                    router.push({
                      pathname: '/apiary/[id]/hive/[hiveId]/log/[actionId]/edit',
                      params: { ...params, actionId: action.id },
                    })
                : undefined
            }
          />
        ))}
      </Stack>
    </Screen>
  );
}
