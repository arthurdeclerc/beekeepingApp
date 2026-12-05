import { View } from 'react-native';
import { useStyles } from './Divider.styles';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  spacing?: 'none' | 'sm' | 'md' | 'lg';
}

export function Divider({ orientation = 'horizontal', spacing = 'none' }: DividerProps) {
  const styles = useStyles();
  return (
    <View
      style={[
        styles.base,
        orientation === 'horizontal' ? styles.horizontal : styles.vertical,
        styles[`spacing_${spacing}` as keyof typeof styles],
      ]}
    />
  );
}
