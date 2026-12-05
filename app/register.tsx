import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useAuthStore } from '../src/state/useAuthStore';
import { AuthFailure } from '../src/services/authService';
import {
  MAX_DISPLAY_NAME_LENGTH,
  validateRegistration,
} from '../src/utils/registrationValidation';
import type { RegistrationErrors } from '../src/utils/registrationValidation';
import { Alert } from '../src/components/Alert';
import { CenteredColumn } from '../src/components/CenteredColumn';
import { Logo } from '../src/components/Logo';
import { InputField } from '../src/components/primitives/InputField';
import { StyledButton } from '../src/components/StyledButton';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { useColors } from '../src/theme/scheme';
import { layout } from '../src/components/layout.styles';

/** Screen text per sign-up failure (Story_001, AF-ACCOUNT-001: never confirm that an email exists). */
function errorMessageFor(error: unknown): string {
  if (error instanceof AuthFailure) {
    switch (error.reason) {
      case 'invalid_registration_code':
        return 'Invalid registration code.';
      case 'invalid_display_name':
        return `Enter a name of 1 to ${MAX_DISPLAY_NAME_LENGTH} characters.`;
      case 'weak_password':
        return 'This password is too weak. Choose a longer one.';
      case 'signup_failed':
        return 'Could not create the account. Check your details or log in instead.';
      case 'network':
        return 'No connection. Check your internet and try again.';
      default:
        break;
    }
  }
  return 'Something went wrong. Please try again.';
}

/** Story_001: create an account with email, password, display name and registration code. */
export default function RegisterScreen() {
  const colors = useColors();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registrationCode, setRegistrationCode] = useState('');
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const { signUp, isLoading, isAuthenticated } = useAuthStore();

  if (isAuthenticated) return <Redirect href="/" />;

  const handleRegister = async () => {
    setFormError(undefined);
    const input = { displayName, email, password, registrationCode };
    const fieldErrors = validateRegistration(input);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    try {
      await signUp(input);
      router.replace('/');
    } catch (error) {
      setFormError(errorMessageFor(error));
    }
  };

  return (
    <KeyboardAvoidingView
      style={layout.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen padding="lg">
        <CenteredColumn>
          <Stack gap="lg">
            <Stack gap="sm" align="center">
              <Logo />
              <Text size="lg" weight="bold">Create account</Text>
            </Stack>

            <Stack gap="md">
              <InputField
                label="Name"
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="How others see you"
                autoComplete="name"
                textContentType="name"
                autoCapitalize="words"
                maxLength={MAX_DISPLAY_NAME_LENGTH}
                returnKeyType="next"
                error={errors.displayName}
                editable={!isLoading}
                testID="name-input"
              />
              <InputField
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                autoCapitalize="none"
                returnKeyType="next"
                error={errors.email}
                editable={!isLoading}
                testID="email-input"
              />
              <InputField
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                error={errors.password}
                editable={!isLoading}
                testID="password-input"
              />
              <InputField
                label="Registration code"
                value={registrationCode}
                onChangeText={setRegistrationCode}
                autoCapitalize="none"
                autoComplete="off"
                returnKeyType="go"
                onSubmitEditing={handleRegister}
                error={errors.registrationCode}
                editable={!isLoading}
                testID="code-input"
              />
              {formError !== undefined && (
                <Alert testID="register-error">
                  <Text size="sm" color={colors.danger}>{formError}</Text>
                </Alert>
              )}
            </Stack>

            <Stack gap="sm">
              <StyledButton
                label="Create account"
                onPress={handleRegister}
                isLoading={isLoading}
                testID="register-button"
              />
              <StyledButton
                label="I already have an account"
                variant="secondary"
                onPress={() => router.replace('/login')}
                testID="go-to-login-button"
              />
            </Stack>
          </Stack>
        </CenteredColumn>
      </Screen>
    </KeyboardAvoidingView>
  );
}
