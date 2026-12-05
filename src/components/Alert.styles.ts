import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme/theme';

export const styles = StyleSheet.create({
  base: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerBackground,
  },
  compact: { paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.md },
  outlined: { borderWidth: 1.5, borderColor: colors.danger },
});
