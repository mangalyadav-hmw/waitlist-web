import { motion } from 'framer-motion';
import type { WaitlistPublicContent } from '../types/waitlist';
import heroArt from '../assets/hero.png';
import { CountdownTimer } from './CountdownTimer';
import { formatCount } from '../utils/timeAgo';
import { WhibeWordmark } from './ui/WhibeWordmark';
import { FloatingShapes } from './decor/FloatingShapes';
import { ProfileAvatars } from './decor/ProfileAvatars';

interface Props {
  content: WaitlistPublicContent;
  onJoinClick: () => void;
  waitlistCount?: number | null;
  serverTimeUtc?: string;
  launchAtUtc?: string;
  launched?: boolean;
  countdownVisible?: boolean;
  launchTimezone?: string;
}

export function HeroSection({
  content,
  onJoinClick,
  waitlistCount,
  serverTimeUtc,
  launchAtUtc,
  launched,
  countdownVisible,
  launchTimezone,
}: Props) {
  return (
    <section className="relative min-h-[100svh] overflow-hidden px-4 pb-14 pt-12 sm:pt-16">
      <FloatingShapes />
      <ProfileAvatars />

      <motion.img
        src={heroArt}
        alt=""
        aria-hidden
        className="pointer-events-none absolute -right-8 top-[18%] w-40 opacity-40 mix-blend-screen sm:right-[8%] sm:w-52 md:w-64"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 0.4, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8 }}
      />

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <WhibeWordmark size="hero" />
        </motion.div>

        <motion.p
          className="mt-10 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          {content.heroSubtitle}
        </motion.p>

        <motion.div
          className="glass-panel glass-panel--countdown mt-10 w-full max-w-lg px-4 py-6 sm:px-6"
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
          className="mt-10 text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          {content.heroHeadline}
        </motion.h2>

        <motion.button
          type="button"
          onClick={onJoinClick}
          className="mt-10 rounded-full bg-white px-10 py-3.5 text-base font-semibold text-[var(--color-whibe-ocean)] shadow-lg shadow-black/20 transition hover:scale-[1.02] hover:bg-[var(--color-whibe-glow)]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          Join the Waitlist
        </motion.button>

        {waitlistCount != null && waitlistCount > 0 && (
          <motion.p
            className="mt-4 text-sm text-white/75"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
          >
            Join {formatCount(waitlistCount)} others waiting for early access
          </motion.p>
        )}
      </div>
    </section>
  );
}