import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { ACTION_TYPE_LABELS, actionSummary } from '../utils/hiveActionLabels';
import type { HiveAction } from '../types/HiveAction';

interface HiveActionCardProps {
  action: HiveAction;
  // Story_010: only given when the user may edit this entry (action.canManage).
  onPress?: () => void;
}

/** One log entry: type, date, details summary, note and author (Story_008/009); tap to edit (Story_010). */
export function HiveActionCard({ action, onPress }: HiveActionCardProps) {
  const colors = useColors();
  const summary = actionSummary(action);
  return (
    <Card onPress={onPress} testID={`hive-action-${action.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Text size="sm" weight="bold">{ACTION_TYPE_LABELS[action.type]}</Text>
          <Text size="sm" color={colors.textMuted}>{action.actionDate}</Text>
        </Row>
        {summary !== '' && <Text weight="medium">{summary}</Text>}
        {action.note !== '' && <Text>{action.note}</Text>}
        <Text size="sm" color={colors.textMuted}>
          by {action.authorName}
          {onPress !== undefined ? ' · tap to edit' : ''}
        </Text>
      </Stack>
    </Card>
  );
}
