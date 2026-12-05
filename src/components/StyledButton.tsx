import { Pressable } from 'react-native';
import { Spinner } from './primitives/Spinner';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { useStyles } from './StyledButton.styles';

interface StyledButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  isLoading?: boolean;
  // Greyed out and not pressable, e.g. when nothing is selected yet.
  disabled?: boolean;
  testID?: string;
}

export function StyledButton({
  label,
  onPress,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  testID,
}: StyledButtonProps) {
  const colors = useColors();
  const styles = useStyles();
  const textColor = variant === 'primary' ? colors.onPrimary : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={isLoading || disabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && variant === 'primary' && styles.primaryPressed,
        pressed && variant === 'secondary' && styles.secondaryPressed,
        (isLoading || disabled) && styles.disabled,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isLoading || disabled, busy: isLoading }}
      testID={testID}
    >
      {isLoading ? (
        <Spinner size="small" color={textColor} />
      ) : (
        <Text weight="bold" size="lg" color={textColor}>{label}</Text>
      )}
    </Pressable>
  );
}
