import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { HONEY_TYPE_LABELS } from '../utils/honeyHarvestValidation';
import type { HoneyHarvest } from '../types/HoneyHarvest';

interface HoneyHarvestCardProps {
  harvest: HoneyHarvest;
  // Only given when the user may change this harvest (harvest.canManage).
  onPress?: () => void;
}

/**
 * A honey harvest in the hive log: kg, honey type, lot number and author (Story_017, AC2).
 * After a move it also names the apiary it was harvested in (Story_016, AC5).
 */
export function HoneyHarvestCard({ harvest, onPress }: HoneyHarvestCardProps) {
  const colors = useColors();
  return (
    <Card onPress={onPress} testID={`honey-harvest-${harvest.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Text size="sm" weight="bold">Honey harvest</Text>
          <Text size="sm" color={colors.textMuted}>{harvest.harvestDate}</Text>
        </Row>
        <Text weight="medium">
          {harvest.kg} kg {HONEY_TYPE_LABELS[harvest.honeyType].toLowerCase()} honey · lot {harvest.lotNumber}
        </Text>
        {harvest.harvestedIn !== undefined && (
          <Text size="sm" color={colors.textMuted}>Harvested in {harvest.harvestedIn}</Text>
        )}
        <Text size="sm" color={colors.textMuted}>
          by {harvest.authorName}
          {onPress !== undefined ? ' · tap to edit' : ''}
        </Text>
      </Stack>
    </Card>
  );
}
