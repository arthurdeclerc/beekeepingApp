import { StyleSheet } from 'react-native';
import { radius, spacing } from '../../theme/theme';
import { themedStyles } from '../../theme/scheme';

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.lg,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.borderStrong,
      borderRadius: radius.lg,
    },
    action: { marginTop: spacing.sm, alignSelf: 'stretch' },
  }),
);
