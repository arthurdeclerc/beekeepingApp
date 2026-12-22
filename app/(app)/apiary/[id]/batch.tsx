import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../src/state/useApiaryStore';
import { useHiveActionStore } from '../../../../src/state/useHiveActionStore';
import { useHiveStore } from '../../../../src/state/useHiveStore';
import { HiveActionForm } from '../../../../src/components/HiveActionForm';
import { ApiaryLoadingScreen } from '../../../../src/components/ApiaryLoadingScreen';
import { StyledButton } from '../../../../src/components/StyledButton';
import { ToggleChip } from '../../../../src/components/ToggleChip';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { Row } from '../../../../src/components/primitives/Row';
import { Screen } from '../../../../src/components/primitives/Screen';
import { Stack } from '../../../../src/components/primitives/Stack';
import { Text } from '../../../../src/components/primitives/Text';
import { canLogActions } from '../../../../src/utils/apiaryPermissions';
import { useColors } from '../../../../src/theme/scheme';
import { suggestFollowUp } from '../../../../src/utils/reminderSuggestion';
import { useReminderStore } from '../../../../src/state/useReminderStore';
import type { HiveActionInput } from '../../../../src/types/HiveAction';
import { layout } from '../../../../src/components/layout.styles';

/**
 * Story_011: log one action for several hives of an apiary. All hives start ticked and can be
 * unticked (OQ-009); saving is disabled with none ticked (BR-BATCH-003). One entry per hive is
 * created all or nothing by the server (BR-BATCH-001).
 * Story_014, BR-BATCH-004: a follow-up suggestion after a batch is ONE reminder for the apiary.
 */
export default function BatchActionScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const hives = useHiveStore((state) => (id === undefined ? undefined : state.hivesByApiary[id]));
  const loadHives = useHiveStore((state) => state.loadHives);
  const logBatch = useHiveActionStore((state) => state.logBatch);
  // undefined until the hives are known; then every hive starts selected.
  const [selectedIds, setSelectedIds] = useState<string[] | undefined>(undefined);

  // Story_015: load the user's follow-up days for the suggestion; on failure 14/7/9 still apply.
  useEffect(() => {
    useReminderStore.getState().loadDefaults().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!hasLoaded) void loadApiaries();
  }, [hasLoaded, loadApiaries]);

  useEffect(() => {
    if (id !== undefined && hives === undefined) void loadHives(id);
  }, [id, hives, loadHives]);

  useEffect(() => {
    if (hives !== undefined && selectedIds === undefined) setSelectedIds(hives.map((hive) => hive.id));
  }, [hives, selectedIds]);

  const apiary = apiaries.find((candidate) => candidate.id === id);

  if (!hasLoaded || (apiary !== undefined && (hives === undefined || selectedIds === undefined))) {
    return <ApiaryLoadingScreen hivesOf={id} />;
  }

  if (
    apiary === undefined ||
    hives === undefined ||
    selectedIds === undefined ||
    !canLogActions(apiary.role) ||
    hives.length === 0
  ) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="You can't log for this apiary"
          description="It has no hives, or your role does not allow logging."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const toggleHive = (hiveId: string) =>
    setSelectedIds((current = []) =>
      current.includes(hiveId) ? current.filter((candidate) => candidate !== hiveId) : [...current, hiveId],
    );

  const handleSubmit = async (input: HiveActionInput) => {
    await logBatch(apiary.id, selectedIds, input);
    const suggestion = suggestFollowUp(input.type, input.actionDate, useReminderStore.getState().defaults);
    if (suggestion === undefined) router.back();
    else router.replace({ pathname: '/apiary/[id]/reminder/new', params: { id: apiary.id, ...suggestion } });
  };

  const count = selectedIds.length;

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'Log for several hives' }} />
      <Screen padding="lg">
        <Stack gap="lg">
          <Stack gap="sm">
            <Text weight="medium">Hives</Text>
            <Row gap="sm" wrap>
              {hives.map((hive) => (
                <ToggleChip
                  key={hive.id}
                  label={hive.name}
                  isActive={selectedIds.includes(hive.id)}
                  disabled={false}
                  onPress={() => toggleHive(hive.id)}
                  role="checkbox"
                  testID={`batch-hive-${hive.name}`}
                />
              ))}
            </Row>
            <Text size="sm" color={count === 0 ? colors.danger : colors.textMuted} testID="batch-count">
              {count === 0 ? 'Select at least one hive.' : `${count} of ${hives.length} hives selected`}
            </Text>
          </Stack>

          <HiveActionForm
            submitLabel={count === 1 ? 'Log for 1 hive' : `Log for ${count} hives`}
            isSubmitDisabled={count === 0}
            onSubmit={handleSubmit}
          />
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
