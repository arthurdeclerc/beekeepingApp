import { EMAIL_PATTERN } from './registrationValidation';
import type { InvitableRole } from '../types/Invitation';

// Order of the role choices in the invite form (Story_003; owner is never invitable).
export const INVITABLE_ROLES: InvitableRole[] = ['contributor', 'administrator', 'read_only'];

/** Field message for the invite email, or undefined when it looks valid (Story_003). */
export function validateInviteEmail(email: string): string | undefined {
  return EMAIL_PATTERN.test(email.trim()) ? undefined : 'Enter a valid email address.';
}
