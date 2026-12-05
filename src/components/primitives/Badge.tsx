import { View } from 'react-native';
import { Text } from './Text';
import { useStyles } from './Badge.styles';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
}

export function Badge({ label, variant = 'default' }: BadgeProps) {
  const { sheet, textColors } = useStyles();
  return (
    <View style={[sheet.base, sheet[variant]]}>
      <Text size="sm" weight="medium" color={textColors[variant]}>{label}</Text>
    </View>
  );
}
