import { Pressable } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Icon } from './primitives/Icon';
import { useColors } from '../theme/scheme';
import { FAB_SIZE, styles } from './FloatingActionButton.styles';

interface FloatingActionButtonProps {
  label: string;
  onPress: () => void;
  testID?: string;
}

/**
 * Primary action in the thumb zone (bottom right), shaped as a honeycomb cell: the one bold
 * shape of the HiveMind look (Story_023). The press colour shows the tap.
 */
export function FloatingActionButton({ label, onPress, testID }: FloatingActionButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={styles.base}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <MaterialCommunityIcons
            name="hexagon"
            size={FAB_SIZE}
            color={pressed ? colors.primaryPressed : colors.primary}
            style={styles.shape}
          />
          <Icon name="add" size={30} color={colors.onPrimary} />
        </>
      )}
    </Pressable>
  );
}
