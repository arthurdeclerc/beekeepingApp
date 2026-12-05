import { View } from 'react-native';
import { queenColorForYear } from '../utils/queenColor';
import { dotStyle } from './QueenColorDot.styles';
import { useColors } from '../theme/scheme';

interface QueenColorDotProps {
  year: number;
  size?: number;
}

// The international marking colour for a queen born in the given year.
export function QueenColorDot({ year, size = 16 }: QueenColorDotProps) {
  const colors = useColors();
  const color = queenColorForYear(year);
  return (
    <View
      accessibilityLabel={`${color.label} marking`}
      style={dotStyle(size, color.hex, colors)}
    />
  );
}
