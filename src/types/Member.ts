import type { ApiaryRole } from './Apiary';

/** A member of an apiary as the owner sees it on the Members screen (Story_005). */
export interface Member {
  userId: string;
  // Display name, or email when the member has no name (DEC-005).
  name: string;
  role: ApiaryRole;
  // The signed-in user's own row.
  isMe: boolean;
}
