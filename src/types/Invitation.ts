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
