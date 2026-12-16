/**
 * Whibe brand background — Figma "Whibe Gradient 1" (Team Connect).
 * Layer order matches the SVG: base linear, deep radial (darken), cyan radial (soft-light).
 * Color stops align with Flutter handoff: #00C1C1 → #00B7C1 → #00ACC1 → #006F9E.
 */
export const WHIBE_MESH = {
  cyan: '#00C1C1',
  teal: '#00B7C1',
  brand: '#00ACC1',
  deep: '#006F9E',
  shade: '#00648F',
} as const;

/** CSS `background-image` stack for full-viewport mesh (use with `background-color: deep`). */
export const WHIBE_BRAND_BACKGROUND_LAYERS = [
  `radial-gradient(ellipse 100% 65% at 100% 36%, rgba(0, 193, 193, 0.6) 0%, rgba(0, 172, 193, 0) 86%)`,
  `radial-gradient(ellipse 100% 100% at 100% 0%, rgba(0, 172, 193, 0) 60.4%, rgba(0, 100, 143, 0.9) 100%)`,
  `linear-gradient(128deg, ${WHIBE_MESH.cyan} 12.5%, ${WHIBE_MESH.teal} 24.5%, ${WHIBE_MESH.brand} 48.6%, ${WHIBE_MESH.deep} 100%)`,
].join(', ');

/** Vertical capsule fill (hero / inbox decorative bars). */
export const WHIBE_CAPSULE_BAR_GRADIENT =
  'linear-gradient(to top, rgba(0, 193, 193, 0.55), rgba(0, 193, 193, 0.06))';