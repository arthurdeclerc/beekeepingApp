import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useReminderStore } from '../state/useReminderStore';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';
import { validateNotificationTime } from '../utils/reminderNotification';
import { StyledButton } from './StyledButton';
import { InputField } from './primitives/InputField';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

/**
 * Story_021: the time of day of reminder notifications on this device (Arthur, 2026-12-08: chosen
 * in Settings, per device, 08:00 by default). Saving moves the notifications already scheduled.
 * On web there are no notifications, so it only says so.
 */
export function NotificationTimeSetting() {
  const colors = useColors();
  const { notificationTime, loadNotificationTime, saveNotificationTime } = useReminderStore();
  const [text, setText] = useState(notificationTime);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    void loadNotificationTime().then(() => setText(useReminderStore.getState().notificationTime));
  }, [loadNotificationTime]);

  const save = async () => {
    setIsSaved(false);
    setError(undefined);
    const validation = validateNotificationTime(text);
    setFieldError(validation);
    if (validation !== undefined) return;
    setIsSaving(true);
    try {
      await saveNotificationTime(text.trim());
      setIsSaved(true);
    } catch (saveError) {
      setError(messageForError(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Stack gap="sm">
      <Text size="lg" weight="bold">Reminder notifications</Text>
      {Platform.OS === 'web' ? (
        <Text size="sm" color={colors.textMuted} testID="notification-time-web">
          Notifications only come on the phone app. Here, reminders are in the apiary&apos;s list.
        </Text>
      ) : (
        <>
          <Text size="sm" color={colors.textMuted}>
            On the due date of a reminder you created on this phone, you get a notification at this time.
          </Text>
          <InputField
            label="Time (HH:MM)"
            value={text}
            onChangeText={(value) => {
              setText(value);
              setIsSaved(false);
            }}
            placeholder="08:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            error={fieldError}
            editable={!isSaving}
            testID="notification-time-input"
          />
          {error !== undefined && <Text size="sm" color={colors.danger}>{error}</Text>}
          {isSaved && <Text size="sm" testID="notification-time-saved">Saved.</Text>}
          <StyledButton
            label="Save time"
            onPress={() => void save()}
            isLoading={isSaving}
            testID="save-notification-time-button"
          />
        </>
      )}
    </Stack>
  );
}
