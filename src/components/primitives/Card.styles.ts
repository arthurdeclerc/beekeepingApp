import { StyleSheet } from 'react-native';
import { radius } from '../../theme/theme';
import { themedStyles } from '../../theme/scheme';

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    base: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
    },
    pressed: { backgroundColor: colors.surfacePressed },
  }),
);
