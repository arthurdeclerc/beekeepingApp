import { StyleSheet } from 'react-native';
import { colors, radius, spacing, touchTarget } from '../theme/theme';

// Primary is filled honey (the one thing to tap); secondary is a grey outline on the background,
// so a stack of secondary buttons stays quiet next to it.
export const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touchTarget + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  secondaryPressed: { backgroundColor: colors.surfacePressed },
  disabled: { opacity: 0.7 },
});
