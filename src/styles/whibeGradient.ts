/**
 * Figma Frame 1385 — Whibe Gradient 1 (1000×1000).
 *
 * Fill stack (bottom → top):
 * 1. Linear @ 100% — #00C1C1 13%, #00B7C1 25%, #00ACC1 49%, #006F9E 100%
 * 2. Radial @ 100%, blend Darken — #00ACC1 0% @ 60%, #00648F @ 100%
 * 3. Radial @ 100%, blend Soft light — #00C1C1 60% @ 0%, #00ACC1 0% @ 86%
 *
 * Rendered in-app via `WhibeGradient1Svg`; `public/whibe-gradient-1.svg` stays in sync.
 */
export const WHIBE_MESH = {
  cyan: '#00C1C1',
  teal: '#00B7C1',
  brand: '#00ACC1',
  deep: '#006F9E',
  shade: '#00648F',
} as const;

export const WHIBE_GRADIENT_1_SVG = '/whibe-gradient-1.svg';

export const WHIBE_CAPSULE_BAR_GRADIENT = `linear-gradient(to top, ${WHIBE_MESH.cyan}8c, ${WHIBE_MESH.cyan}0f)`;