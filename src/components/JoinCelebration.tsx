import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Full-screen "Come in." moment after a successful waitlist join:
 * a door swings open, light floods out, brand confetti bursts, then the welcome lands.
 * Plays through fully (no tap-to-skip). Not shown for reduced-motion users (the caller checks).
 */

const COLORS = ['#ffffff', '#e9fbff', '#b9f3ff', '#7ee8d8', '#00c1c1', '#00acc1'];
// Timeline (seconds). The door draws in, then swings open in one continuous, accelerating motion;
// we pass through it, and only once it's gone does the burst + "Come in." land.
const INTRO = 0.5; // backdrop fades in over the page
const DRAW_AT = 0.2 + INTRO * 0.6; // frame traced in light (starts as the backdrop settles)
const FILL_AT = 0.95 + INTRO * 0.6; // door rises into the frame
const OPEN_AT = 1.7 + INTRO * 0.6; // door starts to open (slow, gaining speed)
const OPEN_DUR = 1.6 / 1.2; // 20% faster
const EXIT_AT = OPEN_AT + OPEN_DUR - 0.21; // as the door hits full speed, we glide through it
const EXIT_END = EXIT_AT + 0.75 / 1.2; // door fully gone
const BURST_AT = EXIT_END - 0.05; // light, rings and confetti
const TEXT_AT = BURST_AT + 0.1;
const TOTAL_MS = (TEXT_AT + 3.2) * 1000; // welcome text holds an extra second

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  tilt: number;
  vt: number;
  color: string;
  round: boolean;
};

function runConfetti(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.46;
  const count = window.innerWidth < 640 ? 120 : 200;
  const pieces: Piece[] = Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 5 + Math.random() * 12;
    return {
      x: cx + (Math.random() - 0.5) * 40,
      y: cy + (Math.random() - 0.5) * 60,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 5,
      w: 5 + Math.random() * 7,
      h: 8 + Math.random() * 10,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      tilt: Math.random() * Math.PI * 2,
      vt: 0.08 + Math.random() * 0.12,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      round: Math.random() < 0.35,
    };
  });

  let raf = 0;
  const start = performance.now();
  const tick = (now: number) => {
    const elapsed = now - start;
    const fade = Math.max(0, 1 - Math.max(0, elapsed - 1900) / 900);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const p of pieces) {
      p.vx *= 0.986;
      p.vy = p.vy * 0.986 + 0.26;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.tilt += p.vt;
      const flip = Math.abs(Math.cos(p.tilt));

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.w / 2, (p.w / 2) * Math.max(flip, 0.25), 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const h = p.h * Math.max(flip, 0.15);
        ctx.fillRect(-p.w / 2, -h / 2, p.w, h);
      }
      ctx.restore();
    }

    if (elapsed < 2900) raf = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  };
  raf = requestAnimationFrame(tick);
  window.addEventListener('resize', resize);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };
}

interface Props {
  firstName: string;
  /** Number was already on the list: same moment, slightly different line */
  alreadyJoined?: boolean;
  onDone: () => void;
}

export function JoinCelebration({ firstName, alreadyJoined = false, onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // Closing (when the timeline ends): jump to the top while the overlay still covers the page,
  // so the user lands on the home screen as it fades away.
  const finish = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    onDoneRef.current();
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    let stopConfetti: () => void = () => {};
    const confettiTimer = window.setTimeout(() => {
      if (canvasRef.current) stopConfetti = runConfetti(canvasRef.current);
    }, BURST_AT * 1000);
    const doneTimer = window.setTimeout(() => finishRef.current(), TOTAL_MS);

    return () => {
      window.clearTimeout(confettiTimer);
      window.clearTimeout(doneTimer);
      stopConfetti();
    };
  }, []);

  const headline = ['Come', 'in.'];

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 46%, rgba(0, 96, 124, 0.94), rgba(0, 34, 50, 0.97))',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
      // Simple, smooth fade over the page. Nothing underneath moves while it plays.
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: INTRO, ease: [0.4, 0, 0.2, 1] } }}
      exit={{ opacity: 0, transition: { duration: 0.45 } }}
      role="status"
      aria-live="polite"
      aria-label={`You're on the Whibe waitlist, ${firstName}.`}
    >
      {/* Light flood when the door opens */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[46%] h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(185,243,255,0.7) 10%, rgba(126,232,216,0.35) 24%, rgba(0,172,193,0.12) 40%, transparent 60%)',
        }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 0.55, 1.1], opacity: [0, 1, 0] }}
        transition={{ delay: EXIT_AT, duration: 1.75, times: [0, 0.36, 1], ease: 'easeOut' }}
      />

      {/* Shockwave rings */}
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[46%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80"
          initial={{ scale: 0.3, opacity: 0 }}
          style={{ opacity: 0 }}
          animate={{ scale: [0.3, 0.3, 5], opacity: [0, 0.9, 0] }}
          transition={{
            delay: BURST_AT + 0.05 + i * 0.18,
            duration: 1.5,
            times: [0, 0.05, 1],
            ease: 'easeOut',
          }}
        />
      ))}

      {/* The door: traced in light, rises in, eases ajar, swings wide, then we walk through it */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2"
        style={{ perspective: 1100 }}
        initial={{ scale: 0.94, opacity: 0, y: 16 }}
        animate={{ scale: [0.94, 1, 1, 3.6], opacity: [0, 1, 1, 0], y: [16, 0] }}
        transition={{
          // Camera push-in starts with the door opening, so the swing and the zoom move together (3D feel)
          scale: {
            duration: EXIT_END,
            times: [0, 1.5 / EXIT_END, OPEN_AT / EXIT_END, 1],
            // Strong ease-in: slow push at first, then keeps accelerating right to the end
            ease: [[0.22, 1, 0.36, 1], 'linear', [0.7, 0, 0.95, 0.5]],
          },
          opacity: {
            duration: EXIT_END,
            times: [0, 1.5 / EXIT_END, EXIT_AT / EXIT_END, 1],
            // fade late so the fast rush stays visible
            ease: [[0.22, 1, 0.36, 1], 'linear', [0.75, 0, 0.95, 0.35]],
          },
          y: { duration: 1.5, ease: [0.22, 1, 0.36, 1] },
        }}
      >
        <div className="relative h-[208px] w-[128px]">
          {/* Light leaking out from behind the door */}
          <motion.div
            className="absolute -inset-12 rounded-full bg-[#dff8ff] blur-2xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.12, 0.12, 0.95] }}
            transition={{
              duration: OPEN_AT + OPEN_DUR,
              times: [0, FILL_AT / (OPEN_AT + OPEN_DUR), OPEN_AT / (OPEN_AT + OPEN_DUR), 1],
              ease: ['easeOut', 'linear', [0.5, 0, 0.9, 0.5]],
            }}
          />

          {/* Doorway: bright inside, door panel rises in from the threshold */}
          <motion.div
            className="absolute inset-[5px] overflow-hidden rounded-t-full rounded-b-[3px]"
            style={{ background: 'linear-gradient(180deg, #ffffff 0%, #effcff 45%, #c4f5ff 100%)' }}
            initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={{ delay: FILL_AT, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="absolute inset-0 rounded-t-full"
              style={{
                transformOrigin: 'left center',
                background: 'linear-gradient(160deg, #0b93aa 0%, #006f9e 100%)',
                boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.22)',
              }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: [0, 0, -112] }}
              transition={{
                duration: OPEN_AT + OPEN_DUR,
                times: [0, OPEN_AT / (OPEN_AT + OPEN_DUR), 1],
                // ease-in: starts gently and keeps gaining speed, no pause
                ease: ['linear', [0.55, 0, 0.85, 0.45]],
              }}
            >
              <span className="absolute right-3 top-1/2 h-2.5 w-2.5 rounded-full bg-white shadow" />
            </motion.div>
          </motion.div>

          {/* Frame + threshold, traced in light */}
          <svg
            className="absolute inset-0 overflow-visible"
            width="128"
            height="208"
            viewBox="0 0 128 208"
            style={{ filter: 'drop-shadow(0 0 8px rgba(185, 243, 255, 0.85))' }}
          >
            {['M64 207 L-34 207', 'M64 207 L162 207'].map((d) => (
              <motion.path
                key={d}
                d={d}
                fill="none"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: DRAW_AT, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
            ))}
            <motion.path
              d="M2.5 205.5 L2.5 64 A61.5 61.5 0 0 1 125.5 64 L125.5 205.5"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: { delay: DRAW_AT + 0.15, duration: 1.0, ease: [0.65, 0, 0.35, 1] },
                opacity: { delay: DRAW_AT + 0.15, duration: 0.2 },
              }}
            />
          </svg>
        </div>
      </motion.div>

      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Welcome */}
      <div className="pointer-events-none relative z-10 px-6 text-center">
        <h2 className="text-6xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_30px_rgba(0,60,80,0.45)] sm:text-8xl">
          {headline.map((word, i) => (
            <motion.span
              key={word}
              className="inline-block"
              style={{ marginRight: i === 0 ? '0.25em' : 0 }}
              // Comes toward you out of the light, continuing the push through the door (no bounce, no rise)
              initial={{ opacity: 0, scale: 0.55, filter: 'blur(14px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ delay: TEXT_AT + i * 0.1, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              {word}
            </motion.span>
          ))}
        </h2>
        <motion.p
          className="mt-4 text-lg font-medium text-white/95 sm:text-xl"
          initial={{ opacity: 0, scale: 0.9, filter: 'blur(6px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ delay: TEXT_AT + 0.45, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          {alreadyJoined
            ? `You're already on the Whibe waitlist, ${firstName}.`
            : `You're on the Whibe waitlist, ${firstName}.`}
        </motion.p>
      </div>
    </motion.div>,
    document.body,
  );
}
