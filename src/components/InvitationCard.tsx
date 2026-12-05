import { useState } from 'react';
import { StyledButton } from './StyledButton';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { ROLE_LABELS } from '../utils/apiaryPermissions';
import { messageForError } from '../utils/errorMessages';
import type { MyInvitation } from '../types/Invitation';

interface InvitationCardProps {
  invitation: MyInvitation;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
}

/** One invitation for the signed-in user with Accept / Decline (Story_004, CAP-003). */
export function InvitationCard({ invitation, onAccept, onDecline }: InvitationCardProps) {
  const colors = useColors();
  const [busy, setBusy] = useState<'accept' | 'decline' | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const respond = async (choice: 'accept' | 'decline') => {
    setError(undefined);
    setBusy(choice);
    try {
      await (choice === 'accept' ? onAccept() : onDecline());
    } catch (respondError) {
      setError(messageForError(respondError));
      setBusy(undefined);
    }
  };

  return (
    <Card testID={`invitation-${invitation.apiaryName}`}>
      <Stack gap="sm" padding="md">
        <Text weight="bold">{invitation.apiaryName}</Text>
        <Text size="sm" color={colors.textMuted}>
          {invitation.invitedByName} invites you as {ROLE_LABELS[invitation.role].toLowerCase()}.
        </Text>
        {error !== undefined && <Text size="sm" color={colors.danger}>{error}</Text>}
        <Row gap="sm">
          <Stack flex={1}>
            <StyledButton
              label="Accept"
              onPress={() => void respond('accept')}
              isLoading={busy === 'accept'}
              disabled={busy === 'decline'}
              testID={`accept-invitation-${invitation.apiaryName}`}
            />
          </Stack>
          <Stack flex={1}>
            <StyledButton
              label="Decline"
              variant="secondary"
              onPress={() => void respond('decline')}
              isLoading={busy === 'decline'}
              disabled={busy === 'accept'}
              testID={`decline-invitation-${invitation.apiaryName}`}
            />
          </Stack>
        </Row>
      </Stack>
    </Card>
  );
}
