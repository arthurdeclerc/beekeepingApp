import { parseJarSizes } from './jarSizeService';
import { ServiceError } from './serviceError';

jest.mock('./supabaseClient', () => ({ supabase: {} }));

// Story_018: rows from jar_sizes.
describe('parseJarSizes', () => {
  it('returns the grams in the order of the rows', () => {
    expect(parseJarSizes([{ grams: 250 }, { grams: 330 }, { grams: 1000 }])).toEqual([250, 330, 1000]);
  });

  it('returns an empty list when the user removed every size', () => {
    expect(parseJarSizes([])).toEqual([]);
  });

  it.each([
    ['not a list', { grams: 250 }],
    ['a row without grams', [{ size: 250 }]],
    ['grams as text', [{ grams: '250' }]],
    ['decimal grams', [{ grams: 250.5 }]],
    ['a null row', [null]],
  ])('rejects %s', (_label, rows) => {
    expect(() => parseJarSizes(rows)).toThrow(ServiceError);
  });
});
