import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useHiveActionStore } from '../../../../../../../src/state/useHiveActionStore';
import { HiveActionForm } from '../../../../../../../src/components/HiveActionForm';
import { Screen } from '../../../../../../../src/components/primitives/Screen';
import type { HiveActionInput } from '../../../../../../../src/types/HiveAction';

/** Story_008/009: add a log entry of any type to a hive. */
export default function NewLogEntryScreen() {
  const { hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const addAction = useHiveActionStore((state) => state.addAction);

  const handleSubmit = async (input: HiveActionInput) => {
    if (hiveId === undefined) return;
    await addAction(hiveId, input);
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'New entry' }} />
      <Screen padding="lg">
        <HiveActionForm onSubmit={handleSubmit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
