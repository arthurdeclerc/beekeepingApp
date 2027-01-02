import { Pressable } from 'react-native';
import type { ComponentProps } from 'react';
import { Icon } from './primitives/Icon';
import { useColors } from '../theme/scheme';
import { styles } from './IconButton.styles';

interface IconButtonProps {
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
  onPress: () => void;
  /** Set for a button in the native header, see HEADER_RETENTION. */
  inHeader?: boolean;
  testID?: string;
}

// Story_029: react-native-screens 4.4 reports header buttons a screen height too high on Android, so
// the smallest finger movement counted as leaving the button and the tap was lost. This is larger than
// any screen. shortcut: sliding off a header button no longer cancels, remove from screens 4.6 on.
const HEADER_RETENTION = 5000;

export function IconButton({ icon, label, onPress, inHeader = false, testID }: IconButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      pressRetentionOffset={inHeader ? HEADER_RETENTION : undefined}
      style={styles.base}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
    >
      <Icon name={icon} size={24} color={colors.text} />
    </Pressable>
  );
}
