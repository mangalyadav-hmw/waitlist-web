import { motion } from 'framer-motion';
import { trackEvent } from '../analytics/analytics';
import type { WaitlistPublicContent } from '../types/waitlist';
import { CountdownTimer } from './CountdownTimer';
import { WhibeWordmark } from './ui/WhibeWordmark';

interface Props {
  content: WaitlistPublicContent;
  onJoinClick: () => void;
  serverTimeUtc?: string;
  launchAtUtc?: string;
  launched?: boolean;
  countdownVisible?: boolean;
  launchTimezone?: string;
}

export function HeroSection({
  onJoinClick,
  serverTimeUtc,
  launchAtUtc,
  launched,
  countdownVisible,
  launchTimezone,
}: Props) {
  return (
    <section className="relative flex min-h-[92svh] items-center overflow-hidden px-4 py-14 sm:py-20">
      {/* Soft light behind the wordmark so the centre doesn't feel empty */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-3xl sm:h-[44rem] sm:w-[44rem]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <WhibeWordmark size="hero" />
        </motion.div>

        <motion.p
          className="mt-6 max-w-xl text-base leading-relaxed text-white sm:text-lg"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          {/* Final subline, set on the page (overrides heroSubtitle from the API) */}
          Join the Whibe waitlist and be among the first to live your social life, your way.
        </motion.p>

        <motion.div
          className="glass-panel glass-panel--countdown mt-8 w-full max-w-lg px-4 py-6 sm:px-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
        >
          <CountdownTimer
            serverTimeUtc={serverTimeUtc}
            launchAtUtc={launchAtUtc}
            launched={launched}
            visible={countdownVisible}
            launchTimezone={launchTimezone}
            compact
          />
        </motion.div>

        <motion.h2
          className="mt-8 text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          {/* Final headline, set on the page (overrides heroHeadline from the API) */}
          Good things take a countdown.
        </motion.h2>

        <motion.button
          type="button"
          onClick={() => {
            trackEvent('registration_cta_click', {
              button_name: 'join_the_waitlist',
              button_location: 'hero',
              destination_type: 'form',
            });
            onJoinClick();
          }}
          className="mt-8 rounded-full bg-white px-10 py-3.5 text-base font-semibold text-[var(--color-whibe-ocean)] shadow-lg shadow-black/20 transition hover:scale-[1.02] hover:bg-[var(--color-whibe-teal)] hover:text-white"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          Join the Waitlist
        </motion.button>


      </div>
    </section>
  );
}