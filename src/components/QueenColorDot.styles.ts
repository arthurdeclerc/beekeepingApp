import type { ColorPalette } from '../theme/theme';

/**
 * Round dot in the queen's marking colour (Story_023: moved out of the component).
 * `hex` is a data colour from `queenColor.ts`; the outline keeps white visible on white cards and
 * dark blue visible on dark cards (Story_024).
 */
export function dotStyle(size: number, hex: string, colors: ColorPalette) {
  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: hex,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  };
}
