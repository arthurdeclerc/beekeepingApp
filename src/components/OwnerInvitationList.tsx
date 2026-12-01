import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Skeleton } from './primitives/Skeleton';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import { ROLE_LABELS } from '../utils/apiaryPermissions';
import type { Invitation } from '../types/Invitation';

interface OwnerInvitationListProps {
  // undefined while loading.
  invitations: Invitation[] | undefined;
}

/** The owner's view of an apiary's open and declined invitations (Story_003/004/005). */
export function OwnerInvitationList({ invitations }: OwnerInvitationListProps) {
  return (
    <Stack gap="sm">
      <Text size="lg" weight="bold">Invitations</Text>
      {invitations === undefined && <Skeleton height={56} borderRadius={12} />}
      {invitations?.length === 0 && <Text color={colors.textMuted}>No pending invitations.</Text>}
      {invitations?.map((invitation) => (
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
  );
}
