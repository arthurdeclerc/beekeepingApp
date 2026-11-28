import type { RegistrationInput } from '../types/Auth';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8; // OQ-020
export const MAX_DISPLAY_NAME_LENGTH = 50; // DEC-005

export interface RegistrationErrors {
  email?: string;
  password?: string;
  displayName?: string;
  registrationCode?: string;
}

/**
 * Checks the sign-up form before it is sent (Story_001: BR-ACCOUNT-002, OQ-020, DEC-005).
 * The server repeats the code and name checks; this only gives quick field feedback.
 * Returns one message per invalid field; an empty object means the form may be submitted.
 */
export function validateRegistration(input: RegistrationInput): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const name = input.displayName.trim();

  if (name.length === 0 || name.length > MAX_DISPLAY_NAME_LENGTH) {
    errors.displayName = `Enter a name of 1 to ${MAX_DISPLAY_NAME_LENGTH} characters.`;
  }
  if (!EMAIL_PATTERN.test(input.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (input.registrationCode.trim() === '') {
    errors.registrationCode = 'Enter the registration code you received.';
  }
  return errors;
}
