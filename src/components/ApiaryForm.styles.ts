import { StyleSheet } from 'react-native';
import { radius } from '../theme/theme';
import { themedStyles } from '../theme/scheme';

export const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    formError: {
      padding: 12,
      borderRadius: radius.md,
      backgroundColor: colors.dangerBackground,
    },
  }),
);
