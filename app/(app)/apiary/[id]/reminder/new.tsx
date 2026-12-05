import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../../src/state/useApiaryStore';
import { useHiveStore } from '../../../../../src/state/useHiveStore';
import { useReminderStore } from '../../../../../src/state/useReminderStore';
import { Alert } from '../../../../../src/components/Alert';
import { StyledButton } from '../../../../../src/components/StyledButton';
import { ToggleChip } from '../../../../../src/components/ToggleChip';
import { EmptyState } from '../../../../../src/components/primitives/EmptyState';
import { InputField } from '../../../../../src/components/primitives/InputField';
import { Row } from '../../../../../src/components/primitives/Row';
import { Screen } from '../../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../src/components/primitives/Text';
import { useColors } from '../../../../../src/theme/scheme';
import { canManageReminders } from '../../../../../src/utils/apiaryPermissions';
import { messageForError } from '../../../../../src/utils/errorMessages';
import { todayIsoDate } from '../../../../../src/utils/hiveActionValidation';
import { MAX_REMINDER_TITLE_LENGTH, validateReminderForm } from '../../../../../src/utils/reminderValidation';
import type { ReminderFormErrors } from '../../../../../src/utils/reminderValidation';
import type { ReminderInput } from '../../../../../src/types/Reminder';
import { layout } from '../../../../../src/components/layout.styles';

/**
 * Story_012: create a reminder (title + due date) on the whole apiary or one of its hives.
 * Opened from the hive screen, that hive is preselected (`hiveId` param). Contributor+ only;
 * the database enforces the same (BR-REMIND-002).
 * Story_014: after logging a varroa treatment, feeding or inspection, the log and batch screens
 * open this screen with a suggested `title` and `dueDate`; the user saves it (accept), changes
 * the date first, or skips (nothing is created).
 */
export default function NewReminderScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ id: string; hiveId?: string; title?: string; dueDate?: string }>();
  const { id, hiveId } = params;
  const isSuggestion = params.title !== undefined;
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const hives = useHiveStore((state) => (id === undefined ? undefined : state.hivesByApiary[id]));
  const loadHives = useHiveStore((state) => state.loadHives);
  const addReminder = useReminderStore((state) => state.addReminder);
  const [form, setForm] = useState<ReminderInput>({
    title: params.title ?? '',
    dueDate: params.dueDate ?? todayIsoDate(),
    hiveId,
  });
  const [errors, setErrors] = useState<ReminderFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!hasLoaded) void loadApiaries();
  }, [hasLoaded, loadApiaries]);

  useEffect(() => {
    if (id !== undefined && hives === undefined) void loadHives(id);
  }, [id, hives, loadHives]);

  const apiary = apiaries.find((candidate) => candidate.id === id);

  if (!hasLoaded || hives === undefined) {
    return (
      <Screen padding="lg">
        <Skeleton height={120} borderRadius={12} />
      </Screen>
    );
  }

  if (apiary === undefined || !canManageReminders(apiary.role)) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="You can't add reminders here"
          description="The apiary does not exist, or your role does not allow it."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const update = (changes: Partial<ReminderInput>) => setForm((current) => ({ ...current, ...changes }));

  const handleSave = async () => {
    setFormError(undefined);
    const result = validateReminderForm(form);
    setErrors(result.errors);
    if (result.input === undefined) return;
    setIsSaving(true);
    try {
      await addReminder(apiary.id, result.input);
      router.back();
    } catch (error) {
      setFormError(messageForError(error));
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: isSuggestion ? 'Plan a follow-up' : 'New reminder' }} />
      <Screen padding="lg">
        <Stack gap="md">
          {isSuggestion && (
            <Text testID="reminder-suggestion">Entry saved. Plan a follow-up reminder? Change the date or skip it.</Text>
          )}
          <InputField
            label="Title"
            value={form.title}
            onChangeText={(title) => update({ title })}
            placeholder="Check queen"
            maxLength={MAX_REMINDER_TITLE_LENGTH}
            error={errors.title}
            editable={!isSaving}
            testID="reminder-title-input"
          />
          <InputField
            label="Due date"
            value={form.dueDate}
            onChangeText={(dueDate) => update({ dueDate })}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            error={errors.dueDate}
            editable={!isSaving}
            testID="reminder-date-input"
          />
          <Stack gap="sm">
            <Text weight="medium">For</Text>
            <Row gap="sm" wrap>
              <ToggleChip
                label="Whole apiary"
                isActive={form.hiveId === undefined}
                disabled={isSaving}
                onPress={() => update({ hiveId: undefined })}
                role="radio"
                testID="reminder-target-apiary"
              />
              {hives.map((hive) => (
                <ToggleChip
                  key={hive.id}
                  label={hive.name}
                  isActive={form.hiveId === hive.id}
                  disabled={isSaving}
                  onPress={() => update({ hiveId: hive.id })}
                  role="radio"
                  testID={`reminder-target-${hive.id}`}
                />
              ))}
            </Row>
          </Stack>

          {formError !== undefined && (
            <Alert testID="reminder-error">
              <Text size="sm" color={colors.danger}>{formError}</Text>
            </Alert>
          )}

          <StyledButton
            label="Save reminder"
            onPress={() => void handleSave()}
            isLoading={isSaving}
            testID="save-reminder-button"
          />
          {isSuggestion && (
            <StyledButton
              label="Skip"
              variant="secondary"
              onPress={() => router.back()}
              disabled={isSaving}
              testID="skip-reminder-button"
            />
          )}
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
