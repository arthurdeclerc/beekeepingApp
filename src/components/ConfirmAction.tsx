import { useState } from 'react';
import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';

interface ConfirmActionProps {
  label: string;
  question: string;
  detail: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  testID: string;
}

/**
 * A button that asks for confirmation before an action that can't be undone (Story_006:
 * remove a member, cancel an invitation). Shows the server error if the action fails.
 * Test ids: `<testID>` opens, `<testID>-confirm` confirms, `<testID>-keep` closes.
 */
export function ConfirmAction({ label, question, detail, confirmLabel, onConfirm, testID }: ConfirmActionProps) {
  const colors = useColors();
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const confirm = async () => {
    setError(undefined);
    setIsBusy(true);
    try {
      await onConfirm();
      setIsOpen(false);
    } catch (confirmError) {
      setError(messageForError(confirmError));
    } finally {
      setIsBusy(false);
    }
  };

  if (!isOpen) {
    return <StyledButton label={label} variant="secondary" onPress={() => setIsOpen(true)} testID={testID} />;
  }

  return (
    <Alert outlined testID={`${testID}-dialog`}>
      <Stack gap="md">
        <Text weight="bold">{question}</Text>
        <Text size="sm">{detail}</Text>
        {error !== undefined && <Text size="sm" color={colors.danger}>{error}</Text>}
        <StyledButton label={confirmLabel} onPress={() => void confirm()} isLoading={isBusy} testID={`${testID}-confirm`} />
        <StyledButton
          label="Keep"
          variant="secondary"
          onPress={() => setIsOpen(false)}
          disabled={isBusy}
          testID={`${testID}-keep`}
        />
      </Stack>
    </Alert>
  );
}
