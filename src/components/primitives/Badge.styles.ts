import { StyleSheet } from 'react-native';
import { radius, spacing } from '../../theme/theme';
import { themedStyles } from '../../theme/scheme';

export const useStyles = themedStyles((colors) => ({
  sheet: StyleSheet.create({
    base: {
      alignSelf: 'flex-start',
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 3,
      borderRadius: radius.sm,
    },
    default: { backgroundColor: colors.neutralBackground },
    success: { backgroundColor: colors.successBackground },
    warning: { backgroundColor: colors.honeyBackground },
    error: { backgroundColor: colors.dangerBackground },
  }),
  // Text colour per variant, each checked for 4.5:1 on its background (contrast.test.ts).
  textColors: {
    default: colors.text,
    success: colors.onSuccess,
    warning: colors.onHoney,
    error: colors.danger,
  },
}));
