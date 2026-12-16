/**
 * Figma asset: Whibe Gradient 1 (Team Connect).
 *
 * Layers (bottom → top), matching the right panel in Figma:
 * 1. Linear — #00C1C1, #00B7C1, #00ACC1, #006F9E (user-space vector in SVG)
 * 2. Radial — #00ACC1 → #00648F, blend: darken
 * 3. Radial — #00C1C1 (60% opacity) → #00ACC1 (0% opacity), blend: soft-light
 *
 * Body background uses the exported SVG so transforms, stops, and blend modes stay 1:1.
 */
export const WHIBE_MESH = {
  cyan: '#00C1C1',
  teal: '#00B7C1',
  brand: '#00ACC1',
  deep: '#006F9E',
  shade: '#00648F',
} as const;

/** Public Figma export — do not approximate with CSS gradients. */
export const WHIBE_GRADIENT_1_SVG = '/whibe-gradient-1.svg';