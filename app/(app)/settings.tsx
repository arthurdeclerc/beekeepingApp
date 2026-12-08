import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack } from 'expo-router';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useReminderStore } from '../../src/state/useReminderStore';
import { useJarSizeStore } from '../../src/state/useJarSizeStore';
import { Alert } from '../../src/components/Alert';
import { ReminderDefaultsForm } from '../../src/components/ReminderDefaultsForm';
import { JarSizeList } from '../../src/components/JarSizeList';
import { AppearanceSetting } from '../../src/components/AppearanceSetting';
import { NotificationTimeSetting } from '../../src/components/NotificationTimeSetting';
import { Divider } from '../../src/components/primitives/Divider';
import { StyledButton } from '../../src/components/StyledButton';
import { InputField } from '../../src/components/primitives/InputField';
import { Screen } from '../../src/components/primitives/Screen';
import { Skeleton } from '../../src/components/primitives/Skeleton';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { nameOrEmail } from '../../src/utils/displayName';
import { messageForError } from '../../src/utils/errorMessages';
import { MAX_DISPLAY_NAME_LENGTH, validateDisplayName } from '../../src/utils/registrationValidation';
import { useColors } from '../../src/theme/scheme';
import { layout } from '../../src/components/layout.styles';

/**
 * Story_002: set or change the display name others see as author (DEC-005).
 * Story_015: the user's follow-up days per action type.
 * Story_018: the user's jar sizes.
 * Story_024: Appearance (System / Light / Dark), remembered on this device.
 * Story_021: the time of reminder notifications, on this device.
 */
export default function SettingsScreen() {
  const colors = useColors();
  const { user, displayName, loadDisplayName, saveDisplayName } = useAuthStore();
  const { defaults, loadDefaults, saveDefaults } = useReminderStore();
  const { sizes, loadSizes, addSize, removeSize } = useJarSizeStore();
  const [name, setName] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaved, setIsSaved] = useState(false);

  // Load once and prefill the fields with the stored name ('' for accounts without one) and days.
  useEffect(() => {
    // The name is prefilled even when loading the days fails (those then show 14/7/9).
    Promise.all([
      loadDisplayName().then(() => setName(useAuthStore.getState().displayName)),
      loadDefaults(),
      loadSizes(),
    ])
      .catch((error: unknown) => setFormError(messageForError(error)))
      .finally(() => setHasLoaded(true));
  }, [loadDisplayName, loadDefaults, loadSizes]);

  const handleSave = async () => {
    setIsSaved(false);
    setFormError(undefined);
    const error = validateDisplayName(name);
    setFieldError(error);
    if (error !== undefined) return;

    setIsSaving(true);
    try {
      await saveDisplayName(name);
      setName(useAuthStore.getState().displayName);
      setIsSaved(true);
    } catch (saveError) {
      setFormError(messageForError(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={layout.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'Settings' }} />
      <Screen padding="lg">
        {!hasLoaded ? (
          <Skeleton height={120} borderRadius={12} />
        ) : (
          <Stack gap="md">
            <InputField
              label="Name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setIsSaved(false);
              }}
              placeholder="How others see you"
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              maxLength={MAX_DISPLAY_NAME_LENGTH}
              error={fieldError}
              editable={!isSaving}
              testID="display-name-input"
            />
            <Text size="sm" color={colors.textMuted} testID="shown-as">
              Others see you as: {nameOrEmail(displayName, user?.email ?? '')}
            </Text>
            {formError !== undefined && (
              <Alert testID="settings-error">
                <Text size="sm" color={colors.danger}>{formError}</Text>
              </Alert>
            )}
            {isSaved && (
              <Text size="sm" testID="settings-saved">Saved.</Text>
            )}
            <StyledButton
              label="Save name"
              onPress={() => void handleSave()}
              isLoading={isSaving}
              testID="save-display-name-button"
            />
            <Divider />
            <ReminderDefaultsForm initialValues={defaults} onSubmit={saveDefaults} />
            <Divider />
            <NotificationTimeSetting />
            <Divider />
            <JarSizeList sizes={sizes} onAdd={addSize} onRemove={removeSize} />
            <Divider />
            <AppearanceSetting />
          </Stack>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
