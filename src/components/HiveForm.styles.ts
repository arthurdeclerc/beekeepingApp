import { StyleSheet } from 'react-native';
import { radius, spacing } from '../theme/theme';
import { themedStyles } from '../theme/scheme';

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    colorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    formError: {
      padding: 12,
      borderRadius: radius.md,
      backgroundColor: colors.dangerBackground,
    },
  }),
);
