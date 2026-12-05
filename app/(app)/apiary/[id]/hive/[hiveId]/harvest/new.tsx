import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useHoneyHarvestStore } from '../../../../../../../src/state/useHoneyHarvestStore';
import { HoneyHarvestForm } from '../../../../../../../src/components/HoneyHarvestForm';
import { Screen } from '../../../../../../../src/components/primitives/Screen';
import { todayIsoDate } from '../../../../../../../src/utils/hiveActionValidation';
import type { HoneyHarvestInput } from '../../../../../../../src/types/HoneyHarvest';
import { layout } from '../../../../../../../src/components/layout.styles';

/** Story_017: record a honey harvest on a hive; the server gives it the next lot number. */
export default function NewHarvestScreen() {
  const { hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const addHarvest = useHoneyHarvestStore((state) => state.addHarvest);

  const handleSubmit = async (input: HoneyHarvestInput) => {
    if (hiveId === undefined) return;
    await addHarvest(hiveId, input);
    router.back();
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'Honey harvest' }} />
      <Screen padding="lg">
        <HoneyHarvestForm
          initialValues={{ harvestDate: todayIsoDate(), kgText: '', honeyType: 'summer', lotNumber: '' }}
          isEditing={false}
          submitLabel="Save harvest"
          onSubmit={handleSubmit}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
