import { StyleSheet } from 'react-native';
import { radius, spacing, touchTarget } from '../theme/theme';
import { themedStyles } from '../theme/scheme';

// A chosen chip is ink, not honey: honey means "action", ink means "selected" (Story_023).
export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    chip: {
      minHeight: touchTarget,
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.selected, borderColor: colors.selected },
  }),
);
