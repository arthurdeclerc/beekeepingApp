import { useEffect } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useHiveActionStore } from '../../../../../../../src/state/useHiveActionStore';
import { HiveActionForm } from '../../../../../../../src/components/HiveActionForm';
import { Screen } from '../../../../../../../src/components/primitives/Screen';
import { suggestFollowUp } from '../../../../../../../src/utils/reminderSuggestion';
import { useReminderStore } from '../../../../../../../src/state/useReminderStore';
import type { HiveActionInput } from '../../../../../../../src/types/HiveAction';
import { layout } from '../../../../../../../src/components/layout.styles';

/**
 * Story_008/009: add a log entry of any type to a hive. Story_014: after a type with a follow-up
 * (varroa, feeding, inspection) it opens the suggested reminder for this hive instead of going back.
 */
export default function NewLogEntryScreen() {
  const { id, hiveId } = useLocalSearchParams<{ id: string; hiveId: string }>();
  const addAction = useHiveActionStore((state) => state.addAction);

  // Story_015: load the user's follow-up days for the suggestion; on failure 14/7/9 still apply.
  useEffect(() => {
    useReminderStore.getState().loadDefaults().catch(() => undefined);
  }, []);

  const handleSubmit = async (input: HiveActionInput) => {
    if (id === undefined || hiveId === undefined) return;
    await addAction(hiveId, input);
    const suggestion = suggestFollowUp(input.type, input.actionDate, useReminderStore.getState().defaults);
    if (suggestion === undefined) router.back();
    else router.replace({ pathname: '/apiary/[id]/reminder/new', params: { id, hiveId, ...suggestion } });
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'New entry' }} />
      <Screen padding="lg">
        <HiveActionForm onSubmit={handleSubmit} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
