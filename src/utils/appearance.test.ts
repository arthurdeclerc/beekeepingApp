import { parseAppearancePreference, resolveScheme } from './appearance';

describe('parseAppearancePreference', () => {
  it('keeps a known choice', () => {
    expect(parseAppearancePreference('system')).toBe('system');
    expect(parseAppearancePreference('light')).toBe('light');
    expect(parseAppearancePreference('dark')).toBe('dark');
  });

  it('falls back to system when nothing is stored or the value is unknown', () => {
    expect(parseAppearancePreference(null)).toBe('system');
    expect(parseAppearancePreference(undefined)).toBe('system');
    expect(parseAppearancePreference('Dark')).toBe('system');
    expect(parseAppearancePreference('sepia')).toBe('system');
    expect(parseAppearancePreference(1)).toBe('system');
  });
});

describe('resolveScheme', () => {
  it('follows the phone with System', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
  });

  it('uses light with System when the phone reports no setting', () => {
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('system', undefined)).toBe('light');
    expect(resolveScheme('system', 'unspecified')).toBe('light');
  });

  it('lets an in-app choice win over the phone', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('dark', null)).toBe('dark');
  });
});
