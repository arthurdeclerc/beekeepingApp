import { StyleSheet } from 'react-native';
import { themedStyles } from '../../theme/scheme';

// Story_024: the line had no colour (invisible); now a hairline in the card border colour of each set.
export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    base: { backgroundColor: colors.border },
    horizontal: { height: 1, width: '100%' },
    vertical: { width: 1, height: '100%' },
    spacing_none: {},
    spacing_sm: {},
    spacing_md: {},
    spacing_lg: {},
  }),
);
