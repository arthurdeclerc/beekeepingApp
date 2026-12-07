import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useJarringStore } from '../../../../src/state/useJarringStore';
import { Alert } from '../../../../src/components/Alert';
import { ConfirmAction } from '../../../../src/components/ConfirmAction';
import { StyledButton } from '../../../../src/components/StyledButton';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { InputField } from '../../../../src/components/primitives/InputField';
import { Screen } from '../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../src/components/primitives/Stack';
import { Text } from '../../../../src/components/primitives/Text';
import { useColors } from '../../../../src/theme/scheme';
import { messageForError } from '../../../../src/utils/errorMessages';
import { HONEY_TYPE_LABELS } from '../../../../src/utils/honeyHarvestValidation';
import { jarringTotals, toJarringForm, validateJarringEdit } from '../../../../src/utils/jarringValidation';
import type { JarringForm, JarringFormErrors } from '../../../../src/utils/jarringValidation';
import type { Jarring } from '../../../../src/types/Jarring';
import { layout } from '../../../../src/components/layout.styles';

const NO_ERRORS: JarringFormErrors = { kg: {}, count: {} };

/**
 * Story_025: change a jarring's date, kg per source and jars per size, or delete it (CR-003).
 * The harvests stay those of the jarring (OQ-030, Arthur 2026-12-07). The jar sizes are the
 * owner's sizes plus the sizes the jarring already has (a size removed in Settings keeps its jars).
 * Only for users who may jar every source harvest (canEdit, BR-STOCK-001); update_jarring and
 * delete_jarring check the same. A jarring with removals can't be deleted: undo those first.
 */
export default function EditJarringScreen() {
  const colors = useColors();
  const { jarringId } = useLocalSearchParams<{ jarringId: string }>();
  const { inventory, sizesByOwner, loadInventory, loadSizesOf } = useJarringStore();
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const jarring = inventory?.find((candidate) => candidate.id === jarringId);
  const ownerId = jarring?.ownerId;

  // Opened directly (e.g. after a reload): the inventory isn't loaded yet.
  useEffect(() => {
    if (inventory === undefined) loadInventory().catch((error: unknown) => setLoadError(messageForError(error)));
  }, [inventory, loadInventory]);

  useEffect(() => {
    if (ownerId !== undefined && sizesByOwner[ownerId] === undefined) {
      loadSizesOf(ownerId).catch((error: unknown) => setLoadError(messageForError(error)));
    }
  }, [ownerId, sizesByOwner, loadSizesOf]);

  if (loadError !== undefined) {
    return (
      <Screen padding="lg">
        <Alert testID="edit-jarring-load-error">
          <Text size="sm" color={colors.danger}>{loadError}</Text>
        </Alert>
      </Screen>
    );
  }
  if (inventory === undefined || (jarring !== undefined && sizesByOwner[jarring.ownerId] === undefined)) {
    return (
      <Screen padding="lg">
        <Skeleton height={120} borderRadius={12} />
      </Screen>
    );
  }
  if (jarring === undefined || !jarring.canEdit) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="You can't change this jarring"
          description="It does not exist, or you may not jar all of its harvests."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }
  return <EditJarringForm jarring={jarring} ownerSizes={sizesByOwner[jarring.ownerId] ?? []} />;
}

/** The form itself, once the jarring and the owner's sizes are known (so the form starts filled). */
function EditJarringForm({ jarring, ownerSizes }: { jarring: Jarring; ownerSizes: number[] }) {
  const colors = useColors();
  const { updateJarring, deleteJarring } = useJarringStore();
  const [form, setForm] = useState<JarringForm>(() => toJarringForm(jarring));
  const [errors, setErrors] = useState<JarringFormErrors>(NO_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  const sizes = [...new Set([...ownerSizes, ...jarring.lines.map((line) => line.grams)])].sort((a, b) => a - b);
  const { jarGrams, usedGrams } = jarringTotals(form);

  const handleSave = async () => {
    const result = validateJarringEdit(form, jarring);
    setErrors(result.errors);
    if (result.input === undefined) return;
    setIsSaving(true);
    try {
      await updateJarring(jarring.id, result.input);
      router.back();
    } catch (error) {
      setErrors({ ...NO_ERRORS, form: messageForError(error) });
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'Edit jarring' }} />
      <Screen padding="lg">
        <Stack gap="md">
          <Text weight="bold">
            {HONEY_TYPE_LABELS[jarring.honeyType]} {jarring.harvestYear}
          </Text>
          <InputField
            label="Date"
            value={form.jarringDate}
            onChangeText={(jarringDate) => setForm((current) => ({ ...current, jarringDate }))}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            error={errors.jarringDate}
            editable={!isSaving}
            testID="edit-jarring-date-input"
          />
          <Stack gap="sm">
            <Text size="lg" weight="bold">Harvests</Text>
            <Text size="sm" color={colors.textMuted}>
              To use other harvests, delete this jarring and jar again.
            </Text>
          </Stack>
          {jarring.sources.map((source) => (
            <InputField
              key={source.harvestId}
              label={`Kg used from ${source.lotNumber} (${source.kgLeft} kg left)`}
              value={form.kgTexts[source.harvestId] ?? ''}
              onChangeText={(text) =>
                setForm((current) => ({ ...current, kgTexts: { ...current.kgTexts, [source.harvestId]: text } }))
              }
              keyboardType="decimal-pad"
              maxLength={6}
              error={errors.kg[source.harvestId]}
              editable={!isSaving}
              testID={`edit-jarring-kg-${source.lotNumber}`}
            />
          ))}
          <Text size="lg" weight="bold">Jars</Text>
          {sizes.map((grams) => (
            <InputField
              key={grams}
              label={`${grams} g jars`}
              value={form.countTexts[String(grams)] ?? ''}
              onChangeText={(text) =>
                setForm((current) => ({ ...current, countTexts: { ...current.countTexts, [String(grams)]: text } }))
              }
              placeholder="0"
              keyboardType="number-pad"
              maxLength={5}
              error={errors.count[String(grams)]}
              editable={!isSaving}
              testID={`edit-jarring-count-${grams}`}
            />
          ))}
          {/* OQ-023: the difference between honey used and jars is information, not an error. */}
          <Text size="sm" color={colors.textMuted} testID="edit-jarring-totals">
            In jars: {jarGrams / 1000} kg of {usedGrams / 1000} kg used
            {usedGrams > jarGrams ? ` · ${(usedGrams - jarGrams) / 1000} kg not in jars` : ''}
          </Text>
          {errors.form !== undefined && (
            <Alert testID="edit-jarring-error">
              <Text size="sm" color={colors.danger}>{errors.form}</Text>
            </Alert>
          )}
          <StyledButton
            label="Save changes"
            onPress={() => void handleSave()}
            isLoading={isSaving}
            testID="save-jarring-changes-button"
          />
          {jarring.removals.length > 0 ? (
            <Text size="sm" color={colors.textMuted} testID="jarring-cannot-delete">
              Jars of this jarring were removed, so it can't be deleted. Undo those removals first.
            </Text>
          ) : (
            <ConfirmAction
              label="Delete jarring"
              question="Delete this jarring?"
              detail="Its kg go back to the harvests and its jars leave the stock. This cannot be undone."
              confirmLabel="Yes, delete"
              onConfirm={async () => {
                await deleteJarring(jarring.id);
                router.back();
              }}
              testID="delete-jarring"
            />
          )}
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
