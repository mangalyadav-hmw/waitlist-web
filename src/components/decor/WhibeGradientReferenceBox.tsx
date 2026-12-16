/** Figma Frame 1385 at 400×400 — uniform scale of the 1000×1000 Whibe Gradient 1 asset. */
export const WHIBE_GRADIENT_REFERENCE_SIZE_PX = 400;

export function WhibeGradientReferenceBox() {
  return (
    <figure className="m-0 flex flex-col items-center gap-2">
      <div
        className="h-[400px] w-[400px] shrink-0 overflow-hidden"
        style={{ width: WHIBE_GRADIENT_REFERENCE_SIZE_PX, height: WHIBE_GRADIENT_REFERENCE_SIZE_PX }}
        role="img"
        aria-label="Whibe Gradient 1 brand fill (Figma Frame 1385, 400 by 400 pixels)"
      >
        <svg
          width={WHIBE_GRADIENT_REFERENCE_SIZE_PX}
          height={WHIBE_GRADIENT_REFERENCE_SIZE_PX}
          viewBox="0 0 1000 1000"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block"
        >
          <rect width="1000" height="1000" fill="url(#whibe-linear-ref)" />
          <rect
            width="1000"
            height="1000"
            fill="url(#whibe-radial-darken-ref)"
            style={{ mixBlendMode: 'darken' }}
          />
          <rect
            width="1000"
            height="1000"
            fill="url(#whibe-radial-soft-light-ref)"
            style={{ mixBlendMode: 'soft-light' }}
          />
          <defs>
            <linearGradient
              id="whibe-linear-ref"
              x1="274.304"
              y1="0"
              x2="910.113"
              y2="864.343"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="13%" stopColor="#00C1C1" />
              <stop offset="25%" stopColor="#00B7C1" />
              <stop offset="49%" stopColor="#00ACC1" />
              <stop offset="100%" stopColor="#006F9E" />
            </linearGradient>
            <radialGradient
              id="whibe-radial-darken-ref"
              cx="0"
              cy="0"
              r="1"
              gradientTransform="matrix(-1000 1000 -1000 -1632.72 1000 0)"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="60%" stopColor="#00ACC1" stopOpacity="0" />
              <stop offset="100%" stopColor="#00648F" />
            </radialGradient>
            <radialGradient
              id="whibe-radial-soft-light-ref"
              cx="0"
              cy="0"
              r="1"
              gradientTransform="matrix(-1000 634.921 -634.921 -1632.72 1000 365.079)"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#00C1C1" stopOpacity="0.6" />
              <stop offset="86%" stopColor="#00ACC1" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
      </div>
      <figcaption className="text-center text-[11px] text-white/50">
        Whibe Gradient 1 · 400×400 (Figma Frame 1385)
      </figcaption>
    </figure>
  );
}