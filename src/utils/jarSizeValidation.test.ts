import { validateJarSize } from './jarSizeValidation';

// Story_018, AC2/AC3.
describe('validateJarSize', () => {
  const existing = [250, 450, 500, 1000];

  it('accepts a new whole number of grams', () => {
    expect(validateJarSize('330', existing)).toEqual({ grams: 330, error: undefined });
  });

  it('trims spaces and accepts leading zeros', () => {
    expect(validateJarSize(' 0330 ', existing).grams).toBe(330);
  });

  it('rejects 0', () => {
    expect(validateJarSize('0', existing).error).toBe('The size must be more than 0 g.');
  });

  it('rejects a size that is already in the list', () => {
    expect(validateJarSize('500', existing).error).toBe('You already have 500 g.');
  });

  it.each(['', '  ', '12.5', '12,5', '-5', 'abc', '3 30'])('rejects "%s" as not a whole number', (text) => {
    expect(validateJarSize(text, existing).error).toBe('Enter the size as a whole number of grams.');
  });

  it('accepts a size again after it was removed from the list', () => {
    expect(validateJarSize('450', [250, 500, 1000]).grams).toBe(450);
  });
});
