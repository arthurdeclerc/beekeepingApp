import { useState } from 'react';
import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { InputField } from './primitives/InputField';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';
import { FOLLOW_UP_TYPES, validateFollowUpDays } from '../utils/reminderSuggestion';
import type { FollowUpType, ReminderDefaults } from '../types/Reminder';

const LABELS: Record<FollowUpType, string> = {
  varroa_treatment: 'Days after a varroa treatment',
  feeding: 'Days after a feeding',
  inspection: 'Days after an inspection',
};

interface ReminderDefaultsFormProps {
  initialValues: ReminderDefaults;
  onSubmit: (defaults: ReminderDefaults) => Promise<void>;
}

/**
 * Story_015: the user's follow-up days per type, used for the reminder suggested after logging
 * (Story_014). Whole numbers 1-365 (validateFollowUpDays); one save for all three.
 */
export function ReminderDefaultsForm({ initialValues, onSubmit }: ReminderDefaultsFormProps) {
  const colors = useColors();
  const [texts, setTexts] = useState<Record<FollowUpType, string>>({
    varroa_treatment: String(initialValues.varroa_treatment),
    feeding: String(initialValues.feeding),
    inspection: String(initialValues.inspection),
  });
  const [errors, setErrors] = useState<Partial<Record<FollowUpType, string>>>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = async () => {
    setIsSaved(false);
    setFormError(undefined);
    const result = validateFollowUpDays(texts);
    setErrors(result.errors);
    if (result.defaults === undefined) return;
    setIsSaving(true);
    try {
      await onSubmit(result.defaults);
      setIsSaved(true);
    } catch (error) {
      setFormError(messageForError(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Stack gap="md">
      <Stack gap="sm">
        <Text size="lg" weight="bold">Follow-up reminders</Text>
        <Text size="sm" color={colors.textMuted}>
          After logging one of these, the app suggests a reminder this many days later.
        </Text>
      </Stack>
      {FOLLOW_UP_TYPES.map((type) => (
        <InputField
          key={type}
          label={LABELS[type]}
          value={texts[type]}
          onChangeText={(text) => {
            setTexts((current) => ({ ...current, [type]: text }));
            setIsSaved(false);
          }}
          keyboardType="number-pad"
          maxLength={3}
          error={errors[type]}
          editable={!isSaving}
          testID={`follow-up-days-${type}`}
        />
      ))}
      {formError !== undefined && (
        <Alert testID="follow-up-error">
          <Text size="sm" color={colors.danger}>{formError}</Text>
        </Alert>
      )}
      {isSaved && <Text size="sm" testID="follow-up-saved">Saved.</Text>}
      <StyledButton
        label="Save follow-up days"
        onPress={() => void handleSave()}
        isLoading={isSaving}
        testID="save-follow-up-days-button"
      />
    </Stack>
  );
}
