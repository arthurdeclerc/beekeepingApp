import { Pressable } from 'react-native';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import { styles } from './ToggleChip.styles';

interface ToggleChipProps {
  label: string;
  isActive: boolean;
  disabled: boolean;
  onPress: () => void;
  role: 'radio' | 'checkbox';
  testID: string;
}

/** A pill-shaped choice used as radio (pick one) or checkbox (on/off), e.g. hive type or action type. */
export function ToggleChip({ label, isActive, disabled, onPress, role, testID }: ToggleChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, isActive && styles.chipActive]}
      accessibilityRole={role}
      // aria-checked (not accessibilityState): react-native-web 0.19 ignores accessibilityState, so
      // screen readers on web did not hear which chip is chosen. Radio and checkbox both use it.
      aria-checked={isActive}
      testID={testID}
    >
      <Text weight={isActive ? 'bold' : 'medium'} color={isActive ? colors.onSelected : colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}
