import { StyleSheet } from 'react-native';
import { FAB_SIZE } from './FloatingActionButton.styles';
import { spacing } from '../theme/theme';

// Layout styles screens share (screens in `app/` can't have their own .styles.ts; Expo Router).
export const layout = StyleSheet.create({
  fill: { flex: 1 },
  // Empty space at the end of a list so the last card can scroll out from under the + button.
  fabSpacer: { height: FAB_SIZE + spacing.md },
});
