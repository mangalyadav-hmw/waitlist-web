import { motion } from 'framer-motion';
import { WHIBE_CAPSULE_BAR_GRADIENT } from '../../styles/whibeGradient';

const bars = [
  { x: '8%', h: '38%', delay: 0 },
  { x: '18%', h: '55%', delay: 0.4 },
  { x: '78%', h: '48%', delay: 0.2 },
  { x: '88%', h: '62%', delay: 0.6 },
  { x: '92%', h: '36%', delay: 0.1 },
];

export function FloatingShapes() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {bars.map((bar) => (
        <motion.div
          key={bar.x}
          className="absolute bottom-0 w-[3.5rem] rounded-t-full sm:w-[4.5rem]"
          style={{ left: bar.x, height: bar.h, background: WHIBE_CAPSULE_BAR_GRADIENT }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: [0, -12, 0] }}
          transition={{
            duration: 6,
            repeat: Infinity,
            delay: bar.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
      <motion.div
        className="absolute -top-24 right-[10%] h-64 w-64 rounded-full bg-[var(--color-whibe-glow)]/20 blur-3xl"
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 8, repeat: Infinity }}
      />
    </div>
  );
}