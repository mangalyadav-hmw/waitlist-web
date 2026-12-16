import type { SVGProps } from 'react';

/** Figma Frame 1385 — Whibe Gradient 1 (1000×1000 user space). */
export function WhibeGradient1Svg({
  preserveAspectRatio = 'xMidYMid meet',
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 1000 1000"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio={preserveAspectRatio}
      {...props}
    >
      <rect width="1000" height="1000" fill="url(#whibe-linear)" />
      <rect
        width="1000"
        height="1000"
        fill="url(#whibe-radial-darken)"
        style={{ mixBlendMode: 'darken' }}
      />
      <rect
        width="1000"
        height="1000"
        fill="url(#whibe-radial-soft-light)"
        style={{ mixBlendMode: 'soft-light' }}
      />
      <defs>
        <linearGradient
          id="whibe-linear"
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
          id="whibe-radial-darken"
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
          id="whibe-radial-soft-light"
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
  );
}