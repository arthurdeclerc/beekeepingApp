import { darkColors, lightColors } from '../theme/theme';
import type { ColorPalette } from '../theme/theme';
import { contrastRatio } from './contrast';

describe('contrastRatio', () => {
  it('gives 21 for black on white and 1 for equal colours, in either order', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ECEEEA', '#ECEEEA')).toBe(1);
  });
});

// Story_023 AC3 / Story_024 AC5: in both colour sets, every text colour the app draws on a background
// reaches 4.5:1.
describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s palette contrast', (_scheme: string, colors: ColorPalette) => {
  const textPairs: [string, string, string][] = [
    ['text on background', colors.text, colors.background],
    ['text on surface', colors.text, colors.surface],
    ['text on pressed surface', colors.text, colors.surfacePressed],
    ['muted text on background', colors.textMuted, colors.background],
    ['muted text on surface', colors.textMuted, colors.surface],
    ['text on primary', colors.onPrimary, colors.primary],
    ['text on pressed primary', colors.onPrimary, colors.primaryPressed],
    ['text on selected', colors.onSelected, colors.selected],
    ['danger on background', colors.danger, colors.background],
    ['danger on surface', colors.danger, colors.surface],
    ['danger on danger background', colors.danger, colors.dangerBackground],
    ['text on danger background', colors.text, colors.dangerBackground],
    ['text on neutral badge', colors.text, colors.neutralBackground],
    ['owner badge text', colors.onHoney, colors.honeyBackground],
    ['success badge text', colors.onSuccess, colors.successBackground],
  ];

  it.each(textPairs)('%s reaches 4.5:1', (_name, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  // WCAG 1.4.11: the outline that shows where a form field is needs 3:1.
  it.each([colors.background, colors.surface])('field outline reaches 3:1 on %s', (background) => {
    expect(contrastRatio(colors.borderStrong, background)).toBeGreaterThanOrEqual(3);
  });
});
