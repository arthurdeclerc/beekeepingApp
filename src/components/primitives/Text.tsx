import { Text as RNText } from 'react-native';
import { useStyles } from './Text.styles';

interface TextProps {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  weight?: 'normal' | 'medium' | 'bold';
  color?: string;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  testID?: string;
}

/**
 * App text in the house fonts. Bold text at size lg and up is a heading or title (section heading,
 * card title, button label) and gets the display face; everything else uses the body face.
 * Story_023: one rule here keeps headings the same on every screen without touching the screens.
 */
export function Text({
  children,
  size = 'md',
  weight = 'normal',
  color,
  align = 'left',
  numberOfLines,
  testID,
}: TextProps) {
  const styles = useStyles();
  return (
    <RNText
      style={[
        styles.base,
        styles[size],
        weight === 'bold' && size !== 'sm' && size !== 'md' ? styles.display : styles[weight],
        { textAlign: align },
        color !== undefined && { color },
      ]}
      numberOfLines={numberOfLines}
      testID={testID}
    >
      {children}
    </RNText>
  );
}
