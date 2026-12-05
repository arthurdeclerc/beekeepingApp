import { useEffect, useState } from 'react';
import { Stack as RouterStack, router, useLocalSearchParams } from 'expo-router';
import { useApiaryStore } from '../../../../src/state/useApiaryStore';
import { useInvitationStore } from '../../../../src/state/useInvitationStore';
import { useMemberStore } from '../../../../src/state/useMemberStore';
import { Alert } from '../../../../src/components/Alert';
import { ConfirmAction } from '../../../../src/components/ConfirmAction';
import { OwnerInvitationList } from '../../../../src/components/OwnerInvitationList';
import { StyledButton } from '../../../../src/components/StyledButton';
import { ToggleChip } from '../../../../src/components/ToggleChip';
import { Badge } from '../../../../src/components/primitives/Badge';
import { Card } from '../../../../src/components/primitives/Card';
import { EmptyState } from '../../../../src/components/primitives/EmptyState';
import { Row } from '../../../../src/components/primitives/Row';
import { Screen } from '../../../../src/components/primitives/Screen';
import { Skeleton } from '../../../../src/components/primitives/Skeleton';
import { Stack } from '../../../../src/components/primitives/Stack';
import { Text } from '../../../../src/components/primitives/Text';
import { canInvite, ROLE_EXPLANATIONS, ROLE_LABELS } from '../../../../src/utils/apiaryPermissions';
import { messageForError } from '../../../../src/utils/errorMessages';
import { INVITABLE_ROLES } from '../../../../src/utils/invitationValidation';
import { useColors } from '../../../../src/theme/scheme';
import type { InvitableRole } from '../../../../src/types/Invitation';

/**
 * Story_005: the owner sees who has access with which role, changes roles, and reaches the
 * invitations (BR-MEMBER-006). Story_006: removes members and cancels invitations. The owner's own row has no role picker (BR-MEMBER-005).
 * Only the owner gets here; the server functions check it too.
 * Story_028: under each role picker, what the member's current role may do.
 */
export default function MembersScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apiaries, hasLoaded, loadApiaries } = useApiaryStore();
  const members = useMemberStore((state) => (id === undefined ? undefined : state.membersByApiary[id]));
  const membersError = useMemberStore((state) => state.error);
  const { loadMembers, changeRole, removeMember } = useMemberStore();
  const invitations = useInvitationStore((state) => (id === undefined ? undefined : state.pendingByApiary[id]));
  const loadPending = useInvitationStore((state) => state.loadPending);
  const cancelInvitation = useInvitationStore((state) => state.cancel);
  // The member whose role is being saved, and an error from the last change.
  const [savingUserId, setSavingUserId] = useState<string | undefined>(undefined);
  const [changeError, setChangeError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!hasLoaded) void loadApiaries();
  }, [hasLoaded, loadApiaries]);

  // Reload whenever the screen opens: someone may have accepted an invitation meanwhile.
  useEffect(() => {
    if (id === undefined) return;
    void loadMembers(id);
    void loadPending(id);
  }, [id, loadMembers, loadPending]);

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
          title="Only the owner manages members"
          description="Ask the owner of this apiary to change roles or invite beekeepers."
          action={<StyledButton label="Back" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  const handleRoleChange = async (userId: string, role: InvitableRole) => {
    setChangeError(undefined);
    setSavingUserId(userId);
    try {
      await changeRole(apiary.id, userId, role);
    } catch (error) {
      setChangeError(messageForError(error));
    } finally {
      setSavingUserId(undefined);
    }
  };

  return (
    <Screen padding="lg" refreshing={false} onRefresh={() => {
      void loadMembers(apiary.id);
      void loadPending(apiary.id);
    }}>
      <RouterStack.Screen options={{ title: `Members of ${apiary.name}` }} />
      <Stack gap="lg">
        <Stack gap="sm">
          <Text size="lg" weight="bold">Members</Text>
          {members === undefined && membersError === undefined && <Skeleton height={76} borderRadius={12} />}
          {members === undefined && membersError !== undefined && (
            <Text size="sm" color={colors.danger}>{membersError}</Text>
          )}
          {changeError !== undefined && (
            <Alert testID="member-role-error">
              <Text size="sm" color={colors.danger}>{changeError}</Text>
            </Alert>
          )}
          {members?.map((member) => (
            <Card key={member.userId} testID={`member-${member.name}`}>
              <Stack gap="sm" padding="md">
                <Row gap="sm" justify="space-between">
                  <Stack flex={1}>
                    <Text weight="bold" numberOfLines={1}>
                      {member.name}
                      {member.isMe ? ' (you)' : ''}
                    </Text>
                  </Stack>
                  <Badge
                    label={ROLE_LABELS[member.role]}
                    variant={member.role === 'owner' ? 'warning' : 'default'}
                  />
                </Row>
                {member.role !== 'owner' && (
                  <Row gap="sm" wrap>
                    {INVITABLE_ROLES.map((option) => (
                      <ToggleChip
                        key={option}
                        label={ROLE_LABELS[option]}
                        isActive={option === member.role}
                        disabled={savingUserId !== undefined || option === member.role}
                        onPress={() => void handleRoleChange(member.userId, option)}
                        role="radio"
                        testID={`member-${member.name}-role-${option}`}
                      />
                    ))}
                  </Row>
                )}
                {member.role !== 'owner' && (
                  <Text size="sm" color={colors.textMuted} testID={`member-${member.name}-role-explanation`}>
                    {ROLE_EXPLANATIONS[member.role]}
                  </Text>
                )}
                {member.role !== 'owner' && (
                  <ConfirmAction
                    label="Remove from apiary"
                    question={`Remove ${member.name}?`}
                    detail="They lose access to this apiary right away. Their log entries stay."
                    confirmLabel="Yes, remove"
                    onConfirm={() => removeMember(apiary.id, member.userId)}
                    testID={`remove-member-${member.name}`}
                  />
                )}
              </Stack>
            </Card>
          ))}
        </Stack>

        <StyledButton
          label="Invite beekeeper"
          onPress={() => router.push({ pathname: '/apiary/[id]/invite', params: { id: apiary.id } })}
          testID="invite-button"
        />

        <OwnerInvitationList
          invitations={invitations}
          onCancel={(invitation) => cancelInvitation(apiary.id, invitation.id)}
        />
      </Stack>
    </Screen>
  );
}
