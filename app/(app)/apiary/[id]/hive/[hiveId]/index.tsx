import { useEffect } from 'react';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../../../src/state/useApiaryStore';
import { useHiveActionStore } from '../../../../../../src/state/useHiveActionStore';
import { useHiveStore } from '../../../../../../src/state/useHiveStore';
import { useHoneyHarvestStore } from '../../../../../../src/state/useHoneyHarvestStore';
import { useReminderStore } from '../../../../../../src/state/useReminderStore';
import { HiveActionCard } from '../../../../../../src/components/HiveActionCard';
import { HiveCard } from '../../../../../../src/components/HiveCard';
import { HoneyHarvestCard } from '../../../../../../src/components/HoneyHarvestCard';
import { LoadError } from '../../../../../../src/components/LoadError';
import { ReminderList } from '../../../../../../src/components/ReminderList';
import { ApiaryLoadingScreen } from '../../../../../../src/components/ApiaryLoadingScreen';
import { StyledButton } from '../../../../../../src/components/StyledButton';
import { Card } from '../../../../../../src/components/primitives/Card';
import { EmptyState } from '../../../../../../src/components/primitives/EmptyState';
import { Screen } from '../../../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../../src/components/primitives/Text';
import { localIsoDate } from '../../../../../../src/utils/hiveActionValidation';
import { canAddHives, canLogActions, canManageReminders, moveTargets } from '../../../../../../src/utils/apiaryPermissions';
import { useColors } from '../../../../../../src/theme/scheme';
import { mergeHiveLog } from '../../../../../../src/utils/honeyHarvestValidation';

/**
 * Story_008: a hive with its log, newest first. Every member can read; contributor+ can add.
 * Story_017: honey harvests are part of the same log (ADR004, DEC-003).
 * Story_016: "Move hive" when the user is contributor+ here and in another apiary, and the
 * location history (from → to, date, who).
 */
export default function HiveDetailScreen() {
  const colors = useColors();
  const { id, hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const hives = useHiveStore((state) => (id === undefined ? undefined : state.hivesByApiary[id]));
  const loadHives = useHiveStore((state) => state.loadHives);
  const locations = useHiveStore((state) => (hiveId === undefined ? undefined : state.locationsByHive[hiveId]));
  const loadLocations = useHiveStore((state) => state.loadLocations);
  const log = useHiveActionStore((state) => (hiveId === undefined ? undefined : state.logByHive[hiveId]));
  const logError = useHiveActionStore((state) => state.error);
  const loadLog = useHiveActionStore((state) => state.loadLog);
  const harvests = useHoneyHarvestStore((state) => (hiveId === undefined ? undefined : state.harvestsByHive[hiveId]));
  const harvestsError = useHoneyHarvestStore((state) => state.error);
  const loadHarvests = useHoneyHarvestStore((state) => state.loadHarvests);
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
    if (hiveId !== undefined) {
      void loadLog(hiveId);
      void loadHarvests(hiveId);
      void loadLocations(hiveId);
    }
  }, [hiveId, loadLog, loadHarvests, loadLocations]);

  // Story_012: this hive's reminders come from the apiary list (one query per apiary).
  useEffect(() => {
    if (id !== undefined) void loadReminders(id);
  }, [id, loadReminders]);

  const apiary = apiaries.find((candidate) => candidate.id === id);
  const hive = hives?.find((candidate) => candidate.id === hiveId);

  if (!hasLoaded || (apiary !== undefined && hives === undefined)) return <ApiaryLoadingScreen hivesOf={id} />;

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
  const entries = log === undefined || harvests === undefined ? undefined : mergeHiveLog(log, harvests);
  const entriesError = logError ?? harvestsError;

  return (
    <Screen padding="lg" refreshing={false} onRefresh={() => {
        void loadLog(hive.id);
        void loadHarvests(hive.id);
      }}>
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
        {canAddHives(apiary.role) && moveTargets(apiaries, apiary.id).length > 0 && (
          <StyledButton
            label="Move hive"
            variant="secondary"
            onPress={() => router.push({ pathname: '/apiary/[id]/hive/[hiveId]/move', params })}
            testID="move-hive-button"
          />
        )}

        {locations !== undefined && locations.length > 0 && <Text size="lg" weight="bold">Locations</Text>}
        {locations?.map((move) => (
          <Card key={move.id} testID={`hive-move-${move.id}`}>
            <Stack gap="sm" padding="md">
              <Text weight="medium">
                {move.fromApiaryName} → {move.toApiaryName}
              </Text>
              <Text size="sm" color={colors.textMuted}>
                {localIsoDate(move.movedAt)} · by {move.movedByName}
              </Text>
            </Stack>
          </Card>
        ))}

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
        {canLogActions(apiary.role) && (
          <StyledButton
            label="Add honey harvest"
            variant="secondary"
            onPress={() => router.push({ pathname: '/apiary/[id]/hive/[hiveId]/harvest/new', params })}
            testID="add-harvest-button"
          />
        )}

        {entries === undefined && entriesError === undefined && <Skeleton height={76} borderRadius={12} />}
        {entries === undefined && entriesError !== undefined && (
          <LoadError
            message={entriesError}
            onRetry={() => {
              void loadLog(hive.id);
              void loadHarvests(hive.id);
            }}
            testID="hive-log-error"
          />
        )}
        {entries?.length === 0 && (
          <EmptyState title="No entries yet" description="Notes, treatments, feedings, inspections and harvests will show up here." />
        )}
        {entries?.map((action) =>
          action.type === 'honey_harvest' ? (
            <HoneyHarvestCard
              key={action.id}
              harvest={action}
              onPress={
                action.canManage
                  ? () =>
                      router.push({
                        pathname: '/apiary/[id]/hive/[hiveId]/harvest/[harvestId]/edit',
                        params: { ...params, harvestId: action.id },
                      })
                  : undefined
              }
            />
          ) : (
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
          ),
        )}
      </Stack>
    </Screen>
  );
}
