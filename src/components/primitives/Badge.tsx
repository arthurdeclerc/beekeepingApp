import { View } from 'react-native';
import { Text } from './Text';
import { styles, textColors } from './Badge.styles';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
}

export function Badge({ label, variant = 'default' }: BadgeProps) {
  return (
    <View style={[styles.base, styles[variant]]}>
      <Text size="sm" weight="medium" color={textColors[variant]}>{label}</Text>
    </View>
  );
}
