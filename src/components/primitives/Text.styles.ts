import { StyleSheet } from 'react-native';
import { colors, fonts, fontSize } from '../../theme/theme';

// Custom fonts pick their weight by family, not by fontWeight (Android ignores fontWeight for them).
export const styles = StyleSheet.create({
  base: {
    color: colors.text,
  },
  sm: { fontSize: fontSize.sm, lineHeight: 18 },
  md: { fontSize: fontSize.md, lineHeight: 22 },
  lg: { fontSize: fontSize.lg, lineHeight: 24 },
  xl: { fontSize: fontSize.xl, lineHeight: 30, letterSpacing: -0.3 },
  xxl: { fontSize: fontSize.xxl, lineHeight: 38, letterSpacing: -0.5 },
  normal: { fontFamily: fonts.body },
  medium: { fontFamily: fonts.bodyBold },
  bold: { fontFamily: fonts.bodyBold },
  display: { fontFamily: fonts.display },
});
