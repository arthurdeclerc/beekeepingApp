/**
 * Relative luminance of a `#RRGGBB` colour, as defined by WCAG 2.x.
 * Story_023 (AC3): used to check the palette's contrast in a unit test.
 */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG contrast ratio between two `#RRGGBB` colours, from 1 (same) to 21 (black on white).
 * The order of the two colours does not matter.
 * Story_023 (AC3): text needs at least 4.5, large text and field outlines at least 3.
 */
export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
