import { StyleSheet } from 'react-native';
import { spacing } from '../../theme/theme';
import { themedStyles } from '../../theme/scheme';

// Content is a phone-wide column, centred on a wide web window so buttons and cards don't stretch.
const CONTENT_MAX_WIDTH = 640;

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    scroll: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1, backgroundColor: colors.background },
    content: { flexGrow: 1 },
    column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
    none: {},
    sm: { padding: spacing.sm },
    md: { padding: spacing.md },
    lg: { padding: spacing.lg },
  }),
);
