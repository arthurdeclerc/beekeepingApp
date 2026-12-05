import { View } from 'react-native';
import { queenColorForYear } from '../utils/queenColor';
import { dotStyle } from './QueenColorDot.styles';

interface QueenColorDotProps {
  year: number;
  size?: number;
}

// The international marking colour for a queen born in the given year.
export function QueenColorDot({ year, size = 16 }: QueenColorDotProps) {
  const color = queenColorForYear(year);
  return (
    <View
      accessibilityLabel={`${color.label} marking`}
      style={dotStyle(size, color.hex)}
    />
  );
}
