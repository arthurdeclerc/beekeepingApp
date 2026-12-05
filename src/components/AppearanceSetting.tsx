import { useState } from 'react';
import { View } from 'react-native';
import { useAppearanceStore } from '../state/useAppearanceStore';
import { useColors } from '../theme/scheme';
import { APPEARANCE_OPTIONS } from '../utils/appearance';
import { messageForError } from '../utils/errorMessages';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { ToggleChip } from './ToggleChip';
import { styles } from './AppearanceSetting.styles';

/**
 * Story_024: Appearance in Settings. System (default) follows the phone; Light or Dark overrides it
 * until System is picked again. The choice applies at once and is remembered on this device.
 */
export function AppearanceSetting() {
  const colors = useColors();
  const { preference, setPreference } = useAppearanceStore();
  const [error, setError] = useState<string | undefined>(undefined);

  const choose = async (value: typeof preference) => {
    setError(undefined);
    try {
      await setPreference(value);
    } catch (storeError) {
      // The app already switched; only remembering it after a restart failed.
      setError(messageForError(storeError));
    }
  };

  return (
    <Stack gap="sm">
      <Text size="lg" weight="bold">Appearance</Text>
      <Text size="sm" color={colors.textMuted}>
        System follows your phone. Light or Dark always applies on this device.
      </Text>
      <View style={styles.chipRow} accessibilityRole="radiogroup">
        {APPEARANCE_OPTIONS.map((option) => (
          <ToggleChip
            key={option.value}
            label={option.label}
            isActive={option.value === preference}
            disabled={false}
            onPress={() => void choose(option.value)}
            role="radio"
            testID={`appearance-${option.value}`}
          />
        ))}
      </View>
      {error !== undefined && <Text size="sm" color={colors.danger}>{error}</Text>}
    </Stack>
  );
}
