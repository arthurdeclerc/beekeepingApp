import { nameOrEmail } from './displayName';
import { validateDisplayName } from './registrationValidation';

// Story_002 / DEC-005: the shown name and the rules for saving it.
describe('nameOrEmail', () => {
  it('shows the display name when set', () => {
    expect(nameOrEmail('Arthur', 'a@example.com')).toBe('Arthur');
  });

  it('falls back to the email for accounts without a name', () => {
    expect(nameOrEmail('', 'a@example.com')).toBe('a@example.com');
    expect(nameOrEmail('   ', 'a@example.com')).toBe('a@example.com');
  });
});

describe('validateDisplayName', () => {
  it('rejects an empty name', () => {
    expect(validateDisplayName('')).toBeDefined();
    expect(validateDisplayName('   ')).toBeDefined();
  });

  it('accepts 1 to 50 characters after trimming', () => {
    expect(validateDisplayName('A')).toBeUndefined();
    expect(validateDisplayName(` ${'x'.repeat(50)} `)).toBeUndefined();
    expect(validateDisplayName('x'.repeat(51))).toBeDefined();
  });
});
