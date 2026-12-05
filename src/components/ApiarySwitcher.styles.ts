import { StyleSheet } from 'react-native';
import { spacing } from '../theme/theme';

// The chips share ToggleChip's look; only the scrolling row is specific to the switcher.
export const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: 2 },
});
