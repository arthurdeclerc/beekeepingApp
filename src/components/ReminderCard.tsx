import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import type { Reminder } from '../types/Reminder';

interface ReminderCardProps {
  reminder: Reminder;
  isOverdue: boolean;
}

/**
 * One reminder: title, due date, target (hive or whole apiary) and creator (Story_012).
 * Overdue reminders get a red "Overdue" badge and a red date (AC2), so it is not colour alone.
 */
export function ReminderCard({ reminder, isOverdue }: ReminderCardProps) {
  return (
    <Card testID={`reminder-card-${reminder.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Stack flex={1}>
            <Text weight="bold">{reminder.title}</Text>
          </Stack>
          {isOverdue && <Badge label="Overdue" variant="error" />}
        </Row>
        <Text size="sm" color={isOverdue ? colors.danger : colors.textMuted}>
          Due {reminder.dueDate} · {reminder.hiveName ?? 'Whole apiary'}
        </Text>
        <Text size="sm" color={colors.textMuted}>by {reminder.createdByName}</Text>
      </Stack>
    </Card>
  );
}
