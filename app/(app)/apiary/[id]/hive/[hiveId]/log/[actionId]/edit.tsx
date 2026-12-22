import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useHiveActionStore } from '../../../../../../../../src/state/useHiveActionStore';
import { Alert } from '../../../../../../../../src/components/Alert';
import { HiveActionForm } from '../../../../../../../../src/components/HiveActionForm';
import { LoadingScreen } from '../../../../../../../../src/components/LoadingScreen';
import { StyledButton } from '../../../../../../../../src/components/StyledButton';
import { EmptyState } from '../../../../../../../../src/components/primitives/EmptyState';
import { Screen } from '../../../../../../../../src/components/primitives/Screen';
import { Stack } from '../../../../../../../../src/components/primitives/Stack';
import { Text } from '../../../../../../../../src/components/primitives/Text';
import { ACTION_TYPE_LABELS } from '../../../../../../../../src/utils/hiveActionLabels';
import { toActionForm } from '../../../../../../../../src/utils/hiveActionValidation';
import { messageForError } from '../../../../../../../../src/utils/errorMessages';
import { useColors } from '../../../../../../../../src/theme/scheme';
import type { HiveActionInput } from '../../../../../../../../src/types/HiveAction';
import { layout } from '../../../../../../../../src/components/layout.styles';

/**
 * Story_010: correct or delete a log entry. Only offered for entries the user may manage
 * (author with contributor rights, or owner/administrator); the database enforces it too.
 */
export default function EditLogEntryScreen() {
  const colors = useColors();
  const { hiveId, actionId } = useLocalSearchParams<{ id: string; hiveId: string; actionId: string }>();
  const log = useHiveActionStore((state) => (hiveId === undefined ? undefined : state.logByHive[hiveId]));
  const { error: loadError, loadLog, updateAction, deleteAction } = useHiveActionStore();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (hiveId !== undefined && log === undefined) void loadLog(hiveId);
  }, [hiveId, log, loadLog]);

  const action = log?.find((candidate) => candidate.id === actionId);

  if (hiveId !== undefined && log === undefined) {
    return <LoadingScreen error={loadError} onRetry={() => void loadLog(hiveId)} />;
  }

  if (hiveId === undefined || action === undefined || !action.canManage) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="You can't change this entry"
          description="It does not exist, or only its author or an administrator may change it."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const handleSubmit = async (input: HiveActionInput) => {
    await updateAction(hiveId, action.id, input);
    router.back();
  };

  const handleDelete = async () => {
    setDeleteError(undefined);
    setIsDeleting(true);
    try {
      await deleteAction(hiveId, action.id);
      router.back();
    } catch (error) {
      setDeleteError(messageForError(error));
      setIsDeleting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: `Edit ${ACTION_TYPE_LABELS[action.type].toLowerCase()}` }} />
      <Screen padding="lg">
        <Stack gap="lg">
          <HiveActionForm
            initialValues={toActionForm(action)}
            isTypeLocked
            submitLabel="Save changes"
            onSubmit={handleSubmit}
          />

          {!isConfirmingDelete && (
            <StyledButton
              label="Delete entry"
              variant="secondary"
              onPress={() => setIsConfirmingDelete(true)}
              testID="delete-entry-button"
            />
          )}
          {isConfirmingDelete && (
            <Alert outlined testID="delete-entry-confirm">
              <Stack gap="md">
                <Text weight="bold">Delete this entry?</Text>
                <Text size="sm">It disappears from the hive log for everyone. This cannot be undone.</Text>
                {deleteError !== undefined && <Text size="sm" color={colors.danger}>{deleteError}</Text>}
                <StyledButton
                  label="Yes, delete"
                  onPress={() => void handleDelete()}
                  isLoading={isDeleting}
                  testID="confirm-delete-entry-button"
                />
                <StyledButton
                  label="Cancel"
                  variant="secondary"
                  onPress={() => setIsConfirmingDelete(false)}
                  testID="cancel-delete-entry-button"
                />
              </Stack>
            </Alert>
          )}
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
