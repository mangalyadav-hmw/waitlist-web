import { WhibeGradient1Svg } from './WhibeGradient1Svg';

/**
 * Full-viewport Whibe Gradient 1 — Figma Frame 1385 scaled uniformly (`meet`),
 * identical math to a 400×400 preview of the same viewBox.
 */
export function WhibeGradientBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
      <WhibeGradient1Svg className="h-full w-full" preserveAspectRatio="xMidYMid meet" />
    </div>
  );
}