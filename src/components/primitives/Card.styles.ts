import { StyleSheet } from 'react-native';
import { colors, radius } from '../../theme/theme';

export const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  pressed: { backgroundColor: colors.surfacePressed },
});
