import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack } from 'expo-router';
import { useAuthStore } from '../../../src/state/useAuthStore';
import { useJarringStore } from '../../../src/state/useJarringStore';
import { Alert } from '../../../src/components/Alert';
import { StyledButton } from '../../../src/components/StyledButton';
import { ToggleChip } from '../../../src/components/ToggleChip';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { InputField } from '../../../src/components/primitives/InputField';
import { Screen } from '../../../src/components/primitives/Screen';
import { Skeleton } from '../../../src/components/primitives/Skeleton';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { ServiceError } from '../../../src/services/serviceError';
import { useColors } from '../../../src/theme/scheme';
import { messageForError } from '../../../src/utils/errorMessages';
import { todayIsoDate } from '../../../src/utils/hiveActionValidation';
import { HONEY_TYPE_LABELS } from '../../../src/utils/honeyHarvestValidation';
import { jarsText } from '../../../src/utils/honeyInventory';
import {
  canJarTogether,
  dropGoneHarvests,
  HARVEST_GONE,
  jarringTotals,
  validateJarringForm,
} from '../../../src/utils/jarringValidation';
import type { JarringForm, JarringFormErrors } from '../../../src/utils/jarringValidation';
import type { JarrableHarvest } from '../../../src/types/Jarring';
import { layout } from '../../../src/components/layout.styles';

const NO_ERRORS: JarringFormErrors = { kg: {}, count: {} };

/**
 * Story_019: fill jars from one or more harvests (CAP-011). Lists the harvests the user may jar
 * with their remaining kg; after the first choice only harvests of the same owner, honey type and
 * year stay (INV-HONEY-003). Then kg used per harvest and a jar count per size of the owner's
 * jar sizes (Story_018). Saving goes through create_jarring; the remaining kg is reloaded after.
 */
export default function JarHoneyScreen() {
  const colors = useColors();
  const userId = useAuthStore((state) => state.user?.id);
  const { harvests, sizesByOwner, loadHarvests, loadSizesOf, createJarring } = useJarringStore();
  const [form, setForm] = useState<JarringForm>({ jarringDate: todayIsoDate(), kgTexts: {}, countTexts: {} });
  const [errors, setErrors] = useState<JarringFormErrors>(NO_ERRORS);
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const [savedJars, setSavedJars] = useState<number | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadHarvests().catch((error: unknown) => setLoadError(messageForError(error)));
  }, [loadHarvests]);

  const chosen = (harvests ?? []).filter((harvest) => form.kgTexts[harvest.id] !== undefined);
  const first: JarrableHarvest | undefined = chosen[0];
  const ownerId = first?.ownerId;
  const sizes = ownerId === undefined ? undefined : sizesByOwner[ownerId];

  // The jar sizes belong to the honey's owner: load them once a first harvest is chosen. Story_039:
  // also when they were loaded before, because the owner may have changed them in Settings since.
  useEffect(() => {
    if (ownerId !== undefined) {
      loadSizesOf(ownerId).catch((error: unknown) => setLoadError(messageForError(error)));
    }
  }, [ownerId, loadSizesOf]);

  // Choosing or un-choosing a harvest; the jar counts reset when nothing is chosen any more.
  const toggle = (harvest: JarrableHarvest) => {
    setSavedJars(undefined);
    setForm((current) => {
      const kgTexts = { ...current.kgTexts };
      if (kgTexts[harvest.id] === undefined) kgTexts[harvest.id] = '';
      else delete kgTexts[harvest.id];
      return { ...current, kgTexts, countTexts: Object.keys(kgTexts).length === 0 ? {} : current.countTexts };
    });
  };

  // Story_037: un-chooses harvests that are no longer in the loaded list; they are not shown any more,
  // so the user can't do it. Returns whether there were any.
  const dropGone = (): boolean => {
    const kept = dropGoneHarvests(form, useJarringStore.getState().harvests ?? []);
    if (kept === form) return false;
    setForm(kept);
    setErrors({ ...NO_ERRORS, form: HARVEST_GONE });
    return true;
  };

  const handleSave = async () => {
    setSavedJars(undefined);
    if (dropGone()) return;
    const result = validateJarringForm(form, harvests ?? []);
    setErrors(result.errors);
    const { input } = result;
    if (input === undefined) return;
    setIsSaving(true);
    try {
      await createJarring(input);
      setSavedJars(input.lines.reduce((sum, line) => sum + line.count, 0));
      setForm((current) => ({ ...current, kgTexts: {}, countTexts: {} }));
    } catch (error) {
      // Someone else used or deleted this honey first, or the access is gone: show what is left now.
      if (!(error instanceof ServiceError && error.reason === 'network')) await loadHarvests().catch(() => undefined);
      if (!dropGone()) setErrors({ ...NO_ERRORS, form: messageForError(error) });
    } finally {
      setIsSaving(false);
    }
  };

  if (harvests === undefined) {
    return (
      <Screen padding="lg">
        <RouterStack.Screen options={{ title: 'Jar honey' }} />
        {loadError !== undefined ? (
          <Alert testID="jarring-load-error">
            <Text size="sm" color={colors.danger}>{loadError}</Text>
          </Alert>
        ) : (
          <Skeleton height={120} borderRadius={12} />
        )}
      </Screen>
    );
  }

  const visible = first === undefined ? harvests : harvests.filter((harvest) => canJarTogether(harvest, first));
  const { jarGrams, usedGrams } = jarringTotals(form);
  const formError = errors.form !== undefined && (
    <Alert testID="jarring-error">
      <Text size="sm" color={colors.danger}>{errors.form}</Text>
    </Alert>
  );

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'Jar honey' }} />
      <Screen padding="lg">
        <Stack gap="md">
          {savedJars !== undefined && (
            <Text weight="bold" testID="jarring-saved">Saved: {jarsText(savedJars)}.</Text>
          )}
          {harvests.length === 0 ? (
            <>
              {formError}
              <EmptyState title="No honey to jar" description="Harvests with honey left show up here." />
            </>
          ) : (
            <>
              <InputField
                label="Date"
                value={form.jarringDate}
                onChangeText={(jarringDate) => setForm((current) => ({ ...current, jarringDate }))}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                error={errors.jarringDate}
                editable={!isSaving}
                testID="jarring-date-input"
              />
              <Stack gap="sm">
                <Text size="lg" weight="bold">Harvests</Text>
                <Text size="sm" color={colors.textMuted}>
                  Only harvests of the same owner, honey type and year can be jarred together.
                </Text>
              </Stack>
              {visible.map((harvest) => (
                <Stack key={harvest.id} gap="sm">
                  <ToggleChip
                    label={`Lot ${harvest.lotNumber} · ${harvest.remainingKg} kg left`}
                    isActive={form.kgTexts[harvest.id] !== undefined}
                    disabled={isSaving}
                    onPress={() => toggle(harvest)}
                    role="checkbox"
                    testID={`jarring-harvest-${harvest.lotNumber}`}
                  />
                  <Text size="sm" color={colors.textMuted}>
                    {HONEY_TYPE_LABELS[harvest.honeyType]} {harvest.harvestYear} · {harvest.hiveName} · {harvest.apiaryName}
                    {harvest.ownerId === userId ? '' : ` · owner ${harvest.ownerName}`}
                  </Text>
                  {form.kgTexts[harvest.id] !== undefined && (
                    <InputField
                      label={`Kg used from ${harvest.lotNumber}`}
                      value={form.kgTexts[harvest.id]}
                      onChangeText={(text) =>
                        setForm((current) => ({ ...current, kgTexts: { ...current.kgTexts, [harvest.id]: text } }))
                      }
                      placeholder={String(harvest.remainingKg)}
                      keyboardType="decimal-pad"
                      maxLength={6}
                      error={errors.kg[harvest.id]}
                      editable={!isSaving}
                      testID={`jarring-kg-${harvest.lotNumber}`}
                    />
                  )}
                </Stack>
              ))}
              {first !== undefined && (
                <Stack gap="sm">
                  <Text size="lg" weight="bold">Jars</Text>
                  {sizes === undefined ? (
                    <Skeleton height={48} borderRadius={12} />
                  ) : sizes.length === 0 ? (
                    <Text size="sm" color={colors.textMuted} testID="jarring-no-sizes">
                      {/* Story_039: only the owner can add jar sizes (CAP-013). */}
                      {first.ownerId === userId
                        ? 'You have no jar sizes yet. Add them in Settings.'
                        : `${first.ownerName} has no jar sizes yet. Ask them to add some in Settings.`}
                    </Text>
                  ) : (
                    sizes.map((grams) => (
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
                        testID={`jarring-count-${grams}`}
                      />
                    ))
                  )}
                  {/* OQ-023: the difference between honey used and jars is information, not an error. */}
                  <Text size="sm" color={colors.textMuted} testID="jarring-totals">
                    In jars: {jarGrams / 1000} kg of {usedGrams / 1000} kg used
                    {usedGrams > jarGrams ? ` · ${(usedGrams - jarGrams) / 1000} kg not in jars` : ''}
                  </Text>
                </Stack>
              )}
              {formError}
              {loadError !== undefined && (
                <Alert testID="jarring-load-error">
                  <Text size="sm" color={colors.danger}>{loadError}</Text>
                </Alert>
              )}
              <StyledButton
                label="Save jarring"
                onPress={() => void handleSave()}
                isLoading={isSaving}
                testID="save-jarring-button"
              />
            </>
          )}
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
