import { StyleSheet } from 'react-native';
import { spacing } from '../theme/theme';

// The hexagon is drawn by an icon glyph; the square hit area around it stays fully tappable.
export const FAB_SIZE = 68;

export const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: FAB_SIZE,
    height: FAB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The glyph points up; turned a quarter it lies flat like the cells in the logo.
  shape: { position: 'absolute', transform: [{ rotate: '90deg' }] },
});
