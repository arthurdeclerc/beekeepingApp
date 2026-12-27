import { useState } from 'react';
import { ConfirmAction } from './ConfirmAction';
import { StyledButton } from './StyledButton';
import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';
import { localIsoDate } from '../utils/hiveActionValidation';
import type { Reminder } from '../types/Reminder';

interface ReminderCardProps {
  reminder: Reminder;
  isOverdue: boolean;
  // Story_013: only given to contributor+; read-only members get a card without actions.
  onComplete?: () => Promise<void>;
  onDelete?: () => Promise<void>;
}

/**
 * One reminder: title, due date, target (hive or whole apiary) and creator (Story_012).
 * Overdue reminders get a red "Overdue" badge and a red date (AC2), so it is not colour alone.
 * Story_013: a done reminder is greyed with a "Done" badge and who finished it when; open ones
 * get a Done button, and every reminder a Delete with confirmation, when actions are given.
 */
export function ReminderCard({ reminder, isOverdue, onComplete, onDelete }: ReminderCardProps) {
  const colors = useColors();
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const isDone = reminder.doneAt !== undefined;

  const complete = async () => {
    if (onComplete === undefined) return;
    setError(undefined);
    setIsCompleting(true);
    try {
      await onComplete();
    } catch (completeError) {
      setError(messageForError(completeError));
      setIsCompleting(false);
    }
  };

  return (
    <Card testID={`reminder-card-${reminder.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Stack flex={1}>
            <Text weight="bold" color={isDone ? colors.textMuted : colors.text}>{reminder.title}</Text>
          </Stack>
          {isDone && <Badge label="Done" variant="success" />}
          {!isDone && isOverdue && <Badge label="Overdue" variant="error" />}
        </Row>
        <Text size="sm" color={!isDone && isOverdue ? colors.danger : colors.textMuted}>
          Due {reminder.dueDate} · {reminder.hiveName ?? 'Whole apiary'}
        </Text>
        <Text size="sm" color={colors.textMuted}>by {reminder.createdByName}</Text>
        {reminder.doneAt !== undefined && (
          <Text size="sm" color={colors.textMuted} testID={`reminder-done-by-${reminder.id}`}>
            Done by {reminder.doneByName} on {localIsoDate(reminder.doneAt)}
          </Text>
        )}
        {error !== undefined && <Text size="sm" color={colors.danger}>{error}</Text>}
        {!isDone && onComplete !== undefined && (
          <StyledButton
            label="Mark as done"
            onPress={() => void complete()}
            isLoading={isCompleting}
            testID={`complete-reminder-${reminder.id}`}
          />
        )}
        {onDelete !== undefined && (
          <ConfirmAction
            label="Delete reminder"
            question={`Delete "${reminder.title}"?`}
            detail="It disappears for every member of this apiary."
            confirmLabel="Yes, delete"
            onConfirm={onDelete}
            testID={`delete-reminder-${reminder.id}`}
          />
        )}
      </Stack>
    </Card>
  );
}
