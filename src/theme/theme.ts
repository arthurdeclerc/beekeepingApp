/**
 * HiveMind style guide (Story_023, CR-001): "smoke and honey".
 *
 * A cool smoke-grey ground with white surfaces keeps screens calm and readable in sunlight at the hive.
 * Honey is the only warm colour and is kept for the main action on a screen (primary button, + button),
 * so the eye finds "what to tap" first. A chosen item (chip, switcher) is shown in ink, not honey, so
 * selection never looks like an action.
 *
 * Colours are named by role, not by hue; Story_024 adds a dark set with the same names (`darkColors`).
 * Components get the active set from `useColors()` / `themedStyles()` in `src/theme/scheme.ts`.
 * This file is the only place for colour values (data colours such as queen marking colours excepted).
 * Contrast of every text pair is checked in `src/utils/contrast.test.ts`.
 */
export const lightColors = {
  background: '#ECEEEA', // smoke
  surface: '#FFFFFF',
  surfacePressed: '#E2E5E0',
  text: '#1D2420', // ink
  textMuted: '#59625C',
  border: '#D3D8D1', // card outlines (decorative)
  borderStrong: '#737C75', // form field outlines: >= 3:1 against background and surface
  borderFocus: '#1D2420',
  primary: '#F2B01E', // honey
  primaryPressed: '#D99A0B',
  onPrimary: '#1D2420',
  selected: '#1D2420', // chosen chip or apiary
  onSelected: '#FFFFFF',
  neutralBackground: '#E0E4DE', // neutral badge
  honeyBackground: '#FCEBC2', // owner badge
  onHoney: '#6B4500',
  successBackground: '#DCEBD9',
  onSuccess: '#234D27',
  danger: '#B3261E',
  dangerBackground: '#FBE9E7',
  skeleton: '#DADFD8',
} as const;

/** The colour roles every palette fills in. */
export type ColorPalette = Record<keyof typeof lightColors, string>;

/**
 * Story_024 (CR-002): "smoke at night". The same roles as the light set on a deep smoke-green ground
 * (not black), so honey still reads as the only warm colour. Selection flips to light ink.
 */
export const darkColors: ColorPalette = {
  background: '#171D1A',
  surface: '#212824',
  surfacePressed: '#2B332E',
  text: '#E8ECE6',
  textMuted: '#A2ACA5',
  border: '#343D37',
  borderStrong: '#7F8981',
  borderFocus: '#E8ECE6',
  primary: '#F2B01E',
  primaryPressed: '#D99A0B',
  onPrimary: '#1D2420',
  selected: '#E8ECE6',
  onSelected: '#171D1A',
  neutralBackground: '#2F3832',
  honeyBackground: '#3D3016',
  onHoney: '#F5C75A',
  successBackground: '#1F3322',
  onSuccess: '#9FD4A3',
  danger: '#F2867D',
  dangerBackground: '#3A1F1D',
  skeleton: '#2B332E',
};

/** Font family names as loaded by `useFonts` in `app/_layout.tsx` (files in `assets/fonts`). */
export const fonts = {
  // Atkinson Hyperlegible: designed for legibility, for all running text.
  body: 'AtkinsonHyperlegible-Regular',
  bodyBold: 'AtkinsonHyperlegible-Bold',
  // Bricolage Grotesque: the character of the app, for titles and headings only.
  display: 'BricolageGrotesque-Bold',
} as const;

export const fontSize = {
  sm: 13,
  md: 15,
  lg: 17,
  xl: 24,
  xxl: 32,
} as const;

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

// Shape follows hierarchy: controls are tighter than the cards that hold them; chips are pills.
export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

// Flat by design: surfaces are separated by colour and a hairline, not by shadow. No shadow tokens.

// Minimum touch target recommended by iOS/Android guidelines.
export const touchTarget = 48;
