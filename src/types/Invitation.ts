import type { ApiaryRole } from './Apiary';

// INV-MEMBER-002: the owner role is never invited.
export type InvitableRole = Exclude<ApiaryRole, 'owner'>;

export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

/** An invitation of an email address to one apiary with one role (ENT-001, Story_003). */
export interface Invitation {
  id: string;
  apiaryId: string;
  email: string;
  role: InvitableRole;
  status: InvitationStatus;
  createdAt: string;
}

/** A pending invitation for the signed-in user, as shown on the home screen (Story_004). */
export interface MyInvitation {
  id: string;
  apiaryId: string;
  apiaryName: string;
  role: InvitableRole;
  // Display name, or email when the owner has no name (DEC-005).
  invitedByName: string;
  createdAt: string;
}
