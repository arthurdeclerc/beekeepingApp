import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import type { HiveAction } from '../types/HiveAction';

interface HiveActionCardProps {
  action: HiveAction;
}

/** One log entry: date, author and the note (Story_008). */
export function HiveActionCard({ action }: HiveActionCardProps) {
  return (
    <Card testID={`hive-action-${action.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Text size="sm" weight="bold">Note</Text>
          <Text size="sm" color={colors.textMuted}>{action.actionDate}</Text>
        </Row>
        <Text>{action.note}</Text>
        <Text size="sm" color={colors.textMuted}>by {action.authorName}</Text>
      </Stack>
    </Card>
  );
}
