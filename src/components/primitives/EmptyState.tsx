import { View } from 'react-native';
import { Text } from './Text';
import { colors } from '../../theme/theme';
import { styles } from './EmptyState.styles';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

// Story_023: a dashed outline, like an empty frame waiting to be filled.
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <View style={styles.base}>
      <Text size="lg" weight="bold" align="center">{title}</Text>
      {description !== undefined && <Text align="center" color={colors.textMuted}>{description}</Text>}
      {action !== undefined && <View style={styles.action}>{action}</View>}
    </View>
  );
}
