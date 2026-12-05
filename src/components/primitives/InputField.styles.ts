import { Platform, StyleSheet } from 'react-native';
import { fonts, radius, spacing, touchTarget } from '../../theme/theme';
import { themedStyles } from '../../theme/scheme';

// Web only: hide the browser's default focus ring; the field border shows focus instead.
// `as object`: react-native-web supports `outlineStyle`, but React Native's style types don't list it.
export const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as object) : {};

// The border keeps one width in every state, so focus or an error never shifts the layout.
export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    container: { gap: spacing.xs + 2 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: touchTarget + 4,
      borderWidth: 2,
      borderColor: colors.borderStrong,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.md - 2,
    },
    fieldMultiline: { alignItems: 'flex-start', minHeight: 110 },
    fieldFocused: { borderColor: colors.borderFocus },
    fieldError: { borderColor: colors.danger },
    input: {
      flex: 1,
      minHeight: touchTarget,
      fontSize: 16,
      fontFamily: fonts.body,
      color: colors.text,
    },
    inputMultiline: { minHeight: 100, paddingTop: spacing.sm + 2, textAlignVertical: 'top' },
    toggle: {
      minWidth: 32,
      minHeight: touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
