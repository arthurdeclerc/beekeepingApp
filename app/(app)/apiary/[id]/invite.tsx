import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../src/state/useApiaryStore';
import { useInvitationStore } from '../../../../src/state/useInvitationStore';
import { Alert } from '../../../../src/components/Alert';
import { StyledButton } from '../../../../src/components/StyledButton';
import { ToggleChip } from '../../../../src/components/ToggleChip';
import { Badge } from '../../../../src/components/primitives/Badge';
import { Card } from '../../../../src/components/primitives/Card';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { InputField } from '../../../../src/components/primitives/InputField';
import { Row } from '../../../../src/components/primitives/Row';
import { Screen } from '../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../src/components/primitives/Stack';
import { Text } from '../../../../src/components/primitives/Text';
import { canInvite, ROLE_LABELS } from '../../../../src/utils/apiaryPermissions';
import { messageForError } from '../../../../src/utils/errorMessages';
import { INVITABLE_ROLES, validateInviteEmail } from '../../../../src/utils/invitationValidation';
import { colors } from '../../../../src/theme/theme';
import type { InvitableRole } from '../../../../src/types/Invitation';

/**
 * Story_003: the owner invites a beekeeper by email with a role, and sees the pending
 * invitations of this apiary. Only the owner gets here (BR-MEMBER-001); the server checks it too.
 */
export default function InviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const pending = useInvitationStore((state) => (id === undefined ? undefined : state.pendingByApiary[id]));
  const { loadPending, invite } = useInvitationStore();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InvitableRole>('contributor');
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [invitedEmail, setInvitedEmail] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!hasLoaded) void loadApiaries();
  }, [hasLoaded, loadApiaries]);

  useEffect(() => {
    if (id !== undefined) void loadPending(id);
  }, [id, loadPending]);

  const apiary = apiaries.find((candidate) => candidate.id === id);

  if (!hasLoaded) {
    return (
      <Screen padding="lg">
        <Skeleton height={120} borderRadius={12} />
      </Screen>
    );
  }

  if (apiary === undefined || !canInvite(apiary.role)) {
    return (
      <Screen padding="lg">
        <EmptyState
          title="Only the owner can invite"
          description="Ask the owner of this apiary to invite other beekeepers."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const handleInvite = async () => {
    setFormError(undefined);
    setInvitedEmail(undefined);
    const error = validateInviteEmail(email);
    setEmailError(error);
    if (error !== undefined) return;

    setIsSaving(true);
    try {
      await invite(apiary.id, email, role);
      setInvitedEmail(email.trim().toLowerCase());
      setEmail('');
    } catch (inviteError) {
      setFormError(messageForError(inviteError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RouterStack.Screen options={{ title: 'Invite beekeeper' }} />
      <Screen padding="lg">
        <Stack gap="lg">
          <Stack gap="md">
            <Text color={colors.textMuted}>
              The beekeeper sees the invitation in the app after logging in with this email. They can also create an
              account with it later.
            </Text>
            <InputField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="beekeeper@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={emailError}
              editable={!isSaving}
              testID="invite-email-input"
            />
            <Stack gap="sm">
              <Text weight="medium">Role</Text>
              <Row gap="sm" wrap>
                {INVITABLE_ROLES.map((option) => (
                  <ToggleChip
                    key={option}
                    label={ROLE_LABELS[option]}
                    isActive={option === role}
                    disabled={isSaving}
                    onPress={() => setRole(option)}
                    role="radio"
                    testID={`invite-role-${option}`}
                  />
                ))}
              </Row>
            </Stack>
            {formError !== undefined && (
              <Alert testID="invite-error">
                <Text size="sm" color={colors.danger}>{formError}</Text>
              </Alert>
            )}
            {invitedEmail !== undefined && (
              <Text size="sm" testID="invite-sent">Invitation for {invitedEmail} is pending.</Text>
            )}
            <StyledButton
              label="Send invitation"
              onPress={() => void handleInvite()}
              isLoading={isSaving}
              testID="send-invite-button"
            />
          </Stack>

          <Stack gap="sm">
            <Text size="lg" weight="bold">Invitations</Text>
            {pending === undefined && <Skeleton height={56} borderRadius={12} />}
            {pending?.length === 0 && <Text color={colors.textMuted}>No pending invitations.</Text>}
            {pending?.map((invitation) => (
              <Card key={invitation.id} testID={`pending-invitation-${invitation.email}`}>
                <Row gap="sm" justify="space-between">
                  <Stack flex={1} padding="md">
                    <Text numberOfLines={1}>{invitation.email}</Text>
                  </Stack>
                  <Stack padding="md">
                    <Row gap="sm">
                      {invitation.status === 'declined' && <Badge label="Declined" variant="error" />}
                      <Badge label={ROLE_LABELS[invitation.role]} variant="default" />
                    </Row>
                  </Stack>
                </Row>
              </Card>
            ))}
          </Stack>
        </Stack>
      </Screen>
    </KeyboardAvoidingView>
  );
}
