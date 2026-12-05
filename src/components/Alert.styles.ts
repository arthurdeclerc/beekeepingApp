import { StyleSheet } from 'react-native';
import { radius, spacing } from '../theme/theme';
import { themedStyles } from '../theme/scheme';

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    base: {
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.dangerBackground,
    },
    compact: { paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.md },
    outlined: { borderWidth: 1.5, borderColor: colors.danger },
  }),
);
