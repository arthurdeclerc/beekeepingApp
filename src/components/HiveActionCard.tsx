import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import { ACTION_TYPE_LABELS, actionSummary } from '../utils/hiveActionLabels';
import type { HiveAction } from '../types/HiveAction';

interface HiveActionCardProps {
  action: HiveAction;
}

/** One log entry: type, date, details summary, note and author (Story_008, Story_009). */
export function HiveActionCard({ action }: HiveActionCardProps) {
  const summary = actionSummary(action);
  return (
    <Card testID={`hive-action-${action.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Text size="sm" weight="bold">{ACTION_TYPE_LABELS[action.type]}</Text>
          <Text size="sm" color={colors.textMuted}>{action.actionDate}</Text>
        </Row>
        {summary !== '' && <Text weight="medium">{summary}</Text>}
        {action.note !== '' && <Text>{action.note}</Text>}
        <Text size="sm" color={colors.textMuted}>by {action.authorName}</Text>
      </Stack>
    </Card>
  );
}
