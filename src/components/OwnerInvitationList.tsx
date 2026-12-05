import { ConfirmAction } from './ConfirmAction';
import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Skeleton } from './primitives/Skeleton';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { ROLE_LABELS } from '../utils/apiaryPermissions';
import type { Invitation } from '../types/Invitation';

interface OwnerInvitationListProps {
  // undefined while loading.
  invitations: Invitation[] | undefined;
  // Story_006: when given, pending invitations get a Cancel action with confirmation.
  onCancel?: (invitation: Invitation) => Promise<void>;
}

/** The owner's view of an apiary's open and declined invitations (Story_003/004/005). */
export function OwnerInvitationList({ invitations, onCancel }: OwnerInvitationListProps) {
  const colors = useColors();
  return (
    <Stack gap="sm">
      <Text size="lg" weight="bold">Invitations</Text>
      {invitations === undefined && <Skeleton height={56} borderRadius={12} />}
      {invitations?.length === 0 && <Text color={colors.textMuted}>No pending invitations.</Text>}
      {invitations?.map((invitation) => (
        <Card key={invitation.id} testID={`pending-invitation-${invitation.email}`}>
          <Stack padding="md" gap="sm">
            <Row gap="sm" justify="space-between">
              <Stack flex={1}>
                <Text numberOfLines={1}>{invitation.email}</Text>
              </Stack>
              <Row gap="sm">
                {invitation.status === 'declined' && <Badge label="Declined" variant="error" />}
                <Badge label={ROLE_LABELS[invitation.role]} variant="default" />
              </Row>
            </Row>
            {onCancel !== undefined && invitation.status === 'pending' && (
              <ConfirmAction
                label="Cancel invitation"
                question={`Cancel the invitation for ${invitation.email}?`}
                detail="They can no longer accept it."
                confirmLabel="Yes, cancel"
                onConfirm={() => onCancel(invitation)}
                testID={`cancel-invitation-${invitation.email}`}
              />
            )}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
