import { useEffect } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useHoneyHarvestStore } from '../../../../../../../../src/state/useHoneyHarvestStore';
import { ConfirmAction } from '../../../../../../../../src/components/ConfirmAction';
import { HoneyHarvestForm } from '../../../../../../../../src/components/HoneyHarvestForm';
import { LoadingScreen } from '../../../../../../../../src/components/LoadingScreen';
import { StyledButton } from '../../../../../../../../src/components/StyledButton';
import { EmptyState } from '../../../../../../../../src/components/primitives/EmptyState';
import { Screen } from '../../../../../../../../src/components/primitives/Screen';
import { Stack } from '../../../../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../../../../src/components/primitives/Text';
import { useColors } from '../../../../../../../../src/theme/scheme';
import { toHarvestForm } from '../../../../../../../../src/utils/honeyHarvestValidation';
import type { HoneyHarvestInput } from '../../../../../../../../src/types/HoneyHarvest';
import { layout } from '../../../../../../../../src/components/layout.styles';

/**
 * Story_017: change a harvest's date, kg, honey type or lot number, or delete it (agreed
 * 2026-12-03). Only for the author with contributor rights or an owner/administrator, like other
 * log entries; the database enforces the same.
 * Story_019: a harvest in jars can't be deleted and keeps its type and year (agreed 2026-12-04).
 */
export default function EditHarvestScreen() {
  const colors = useColors();
  const { hiveId, harvestId } = useLocalSearchParams<{ id: string; hiveId: string; harvestId: string }>();
  const harvests = useHoneyHarvestStore((state) => (hiveId === undefined ? undefined : state.harvestsByHive[hiveId]));
  const { error: loadError, loadHarvests, updateHarvest, deleteHarvest } = useHoneyHarvestStore();

  useEffect(() => {
    if (hiveId !== undefined && harvests === undefined) void loadHarvests(hiveId);
  }, [hiveId, harvests, loadHarvests]);

  const harvest = harvests?.find((candidate) => candidate.id === harvestId);

  if (hiveId !== undefined && harvests === undefined) {
    return <LoadingScreen error={loadError} onRetry={() => void loadHarvests(hiveId)} />;
  }

  if (hiveId === undefined || harvest === undefined || !harvest.canManage) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="You can't change this harvest"
          description="It does not exist, or only its author or an administrator may change it."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const handleSubmit = async (input: HoneyHarvestInput) => {
    await updateHarvest(hiveId, harvest.id, input);
    router.back();
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: `Harvest ${harvest.lotNumber}` }} />
      <Screen padding="lg">
        <Stack gap="lg">
          <HoneyHarvestForm
            initialValues={toHarvestForm(harvest)}
            isEditing
            submitLabel="Save changes"
            onSubmit={handleSubmit}
            kgUsed={harvest.kgUsed}
          />
          {harvest.kgUsed > 0 ? (
            <Text size="sm" color={colors.textMuted} testID="harvest-cannot-delete">
              This harvest is in jars, so it can't be deleted.
            </Text>
          ) : (
            <ConfirmAction
              label="Delete harvest"
              question={`Delete harvest ${harvest.lotNumber}?`}
              detail="It disappears from the hive log for everyone. This cannot be undone."
              confirmLabel="Yes, delete"
              onConfirm={async () => {
                await deleteHarvest(hiveId, harvest.id);
                router.back();
              }}
              testID="delete-harvest"
            />
          )}
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
