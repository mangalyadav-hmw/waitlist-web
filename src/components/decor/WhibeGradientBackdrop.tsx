import { WHIBE_GRADIENT_1_SVG } from '../../styles/whibeGradient';

/** Fixed full-viewport Figma “Whibe Gradient 1” (1000×1000 asset, cover crop). */
export function WhibeGradientBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
      <img
        src={WHIBE_GRADIENT_1_SVG}
        alt=""
        width={1000}
        height={1000}
        className="h-full w-full object-cover object-center"
        decoding="async"
        fetchPriority="low"
      />
    </div>
  );
}