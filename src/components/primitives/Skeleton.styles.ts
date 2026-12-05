import { StyleSheet } from 'react-native';
import { themedStyles } from '../../theme/scheme';

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    base: { backgroundColor: colors.skeleton },
  }),
);
