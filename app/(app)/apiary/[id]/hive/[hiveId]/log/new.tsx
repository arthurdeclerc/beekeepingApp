import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useHiveActionStore } from '../../../../../../../src/state/useHiveActionStore';
import { Alert } from '../../../../../../../src/components/Alert';
import { StyledButton } from '../../../../../../../src/components/StyledButton';
import { InputField } from '../../../../../../../src/components/primitives/InputField';
import { Screen } from '../../../../../../../src/components/primitives/Screen';
import { Stack } from '../../../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../../../src/components/primitives/Text';
import { messageForError } from '../../../../../../../src/utils/errorMessages';
import {
  MAX_NOTE_LENGTH,
  todayIsoDate,
  validateNote,
} from '../../../../../../../src/utils/hiveActionValidation';
import type { NoteErrors } from '../../../../../../../src/utils/hiveActionValidation';
import { colors } from '../../../../../../../src/theme/theme';

/** Story_008: write a dated note on a hive; the date defaults to today (NFR-USAB-001). */
export default function NewLogEntryScreen() {
  const { hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const addNote = useHiveActionStore((state) => state.addNote);
  const [actionDate, setActionDate] = useState(todayIsoDate());
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<NoteErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (hiveId === undefined) return;
    setFormError(undefined);
    const input = { actionDate, note };
    const fieldErrors = validateNote(input);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setIsSaving(true);
    try {
      await addNote(hiveId, input);
      router.back();
    } catch (error) {
      setFormError(messageForError(error));
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'New note' }} />
      <Screen padding="lg">
        <Stack gap="md">
          <InputField
            label="Date"
            value={actionDate}
            onChangeText={setActionDate}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            error={errors.actionDate}
            editable={!isSaving}
            testID="entry-date-input"
          />
          <InputField
            label="Note"
            value={note}
            onChangeText={setNote}
            placeholder="What did you see or do?"
            multiline
            maxLength={MAX_NOTE_LENGTH}
            error={errors.note}
            editable={!isSaving}
            testID="entry-note-input"
          />
          {formError !== undefined && (
            <Alert testID="entry-error">
              <Text size="sm" color={colors.danger}>{formError}</Text>
            </Alert>
          )}
          <StyledButton
            label="Save note"
            onPress={() => void handleSave()}
            isLoading={isSaving}
            testID="save-entry-button"
          />
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
