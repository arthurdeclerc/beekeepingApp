import { validateRegistration } from './registrationValidation';
import type { RegistrationInput } from '../types/Auth';

// Story_001: client-side checks of the sign-up form (OQ-020, DEC-005).
const valid: RegistrationInput = {
  displayName: 'Arthur',
  email: 'arthur@example.com',
  password: '12345678',
  registrationCode: 'secret-code',
};

describe('validateRegistration', () => {
  it('accepts a complete, valid form', () => {
    expect(validateRegistration(valid)).toEqual({});
  });

  it('requires a display name of 1 to 50 characters after trimming', () => {
    expect(validateRegistration({ ...valid, displayName: '   ' }).displayName).toBeDefined();
    expect(validateRegistration({ ...valid, displayName: 'x'.repeat(51) }).displayName).toBeDefined();
    expect(validateRegistration({ ...valid, displayName: 'x'.repeat(50) }).displayName).toBeUndefined();
    expect(validateRegistration({ ...valid, displayName: ' A ' }).displayName).toBeUndefined();
  });

  it('requires a valid email address', () => {
    expect(validateRegistration({ ...valid, email: 'not-an-email' }).email).toBeDefined();
    expect(validateRegistration({ ...valid, email: ' arthur@example.com ' }).email).toBeUndefined();
  });

  it('requires a password of at least 8 characters', () => {
    expect(validateRegistration({ ...valid, password: '1234567' }).password).toBeDefined();
    expect(validateRegistration({ ...valid, password: '12345678' }).password).toBeUndefined();
  });

  it('requires a registration code', () => {
    expect(validateRegistration({ ...valid, registrationCode: '  ' }).registrationCode).toBeDefined();
  });

  it('reports every invalid field at once', () => {
    const errors = validateRegistration({ displayName: '', email: '', password: '', registrationCode: '' });
    expect(Object.keys(errors).sort()).toEqual(['displayName', 'email', 'password', 'registrationCode']);
  });
});
