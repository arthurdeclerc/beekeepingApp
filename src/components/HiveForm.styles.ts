import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme/theme';

export const styles = StyleSheet.create({
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  formError: {
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.dangerBackground,
  },
});
