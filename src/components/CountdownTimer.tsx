import { AnimatePresence, motion } from 'framer-motion';
import { useServerCountdown } from '../hooks/useServerCountdown';
import { formatLaunchLocationLabel } from '../utils/launchLocationLabel';

interface Props {
  serverTimeUtc?: string;
  launchAtUtc?: string;
  launched?: boolean;
  visible?: boolean;
  launchTimezone?: string;
  /** Tighter layout inside hero glass panel */
  compact?: boolean;
}

function formatUnitValue(label: string, value: number): string {
  if (label === 'Days') return String(value);
  return String(value).padStart(2, '0');
}

function Unit({ label, value, compact }: { label: string; value: number; compact?: boolean }) {
  const display = formatUnitValue(label, value);
  return (
    <div
      className={`flex flex-col items-center rounded-xl px-3 py-3 ring-1 ring-white/35 sm:px-4 sm:py-3.5 ${
        compact ? 'glass-inset min-w-[4.25rem]' : 'glass-panel min-w-[4.75rem] py-4 sm:min-w-[5.75rem] sm:py-5'
      }`}
    >
      <div className="relative h-10 overflow-hidden sm:h-11">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={`${label}-${display}`}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="block text-3xl font-bold tabular-nums sm:text-4xl"
          >
            {display}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 text-xs font-medium uppercase tracking-widest text-white/70">{label}</span>
    </div>
  );
}

export function CountdownTimer({
  serverTimeUtc,
  launchAtUtc,
  launched,
  visible = true,
  launchTimezone,
  compact = false,
}: Props) {
  const countdown = useServerCountdown(serverTimeUtc, launchAtUtc, launched);

  if (!visible) return null;

  if (countdown.launched || launched) {
    return (
      <section className="mx-auto max-w-3xl px-4 text-center" aria-live="polite">
        <h2 className="text-2xl font-bold sm:text-3xl">Whibe is here.</h2>
        <p className="mt-2 text-base text-white/85 sm:text-lg">
          Thank you for being part of the journey. The next chapter starts now.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4" aria-label="Launch countdown">
      <p
        className={`text-center font-medium uppercase tracking-[0.18em] text-white/75 ${
          compact ? 'mb-4 text-[11px]' : 'mb-6 text-sm'
        }`}
      >
        Launching soon · {formatLaunchLocationLabel(launchTimezone)}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        <Unit label="Days" value={countdown.days} compact={compact} />
        <Unit label="Hours" value={countdown.hours} compact={compact} />
        <Unit label="Minutes" value={countdown.minutes} compact={compact} />
        <Unit label="Seconds" value={countdown.seconds} compact={compact} />
      </div>
    </section>
  );
}