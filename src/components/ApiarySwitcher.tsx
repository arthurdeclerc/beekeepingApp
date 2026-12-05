import { Pressable, ScrollView } from 'react-native';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import { styles } from './ApiarySwitcher.styles';
import { styles as chipStyles } from './ToggleChip.styles';
import type { Apiary } from '../types/Apiary';

interface ApiarySwitcherProps {
  apiaries: Apiary[];
  activeId: string;
  onSelect: (id: string) => void;
}

// Switch between apiaries with a single tap.
export function ApiarySwitcher({ apiaries, activeId, onSelect }: ApiarySwitcherProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
    >
      {apiaries.map((apiary) => {
        const isActive = apiary.id === activeId;
        return (
          <Pressable
            key={apiary.id}
            onPress={() => onSelect(apiary.id)}
            style={[chipStyles.chip, isActive && chipStyles.chipActive]}
            accessibilityRole="tab"
            // aria-selected: react-native-web 0.19 ignores accessibilityState (see ToggleChip).
            aria-selected={isActive}
            testID={`switch-apiary-${apiary.id}`}
          >
            <Text weight={isActive ? 'bold' : 'medium'} color={isActive ? colors.onSelected : colors.text}>
              {apiary.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
