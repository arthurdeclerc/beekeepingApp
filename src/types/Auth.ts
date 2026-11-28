export type AuthFailureReason =
  | 'invalid_credentials'
  | 'invalid_registration_code'
  | 'invalid_display_name'
  | 'weak_password'
  | 'signup_failed'
  | 'network'
  | 'unknown';

export interface Credentials {
  email: string;
  password: string;
}

/** Everything a new beekeeper enters to create an account (Story_001). */
export interface RegistrationInput extends Credentials {
  displayName: string;
  registrationCode: string;
}
