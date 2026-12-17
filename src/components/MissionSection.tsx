import { motion } from 'framer-motion';
import type { WaitlistPublicContent } from '../types/waitlist';

/** Final founder note, set on the page (overrides missionQuote / tagline from the API). */
const FOUNDER_NOTE = [
  'We believe a social life should be lived, not scrolled.',
  'So we built a home for it. A place for the people you chose, where plans come together easily and you decide who comes in, all under one roof. No ads. No data selling. No nonsense.',
];
const FOUNDER_TAGLINE = 'Live your social life. Your way.';

/** Figma frame: glass card with founder story + tagline */
export function MissionSection({ content }: { content: WaitlistPublicContent }) {
  return (
    <section className="px-4 py-12 sm:py-16">
      <motion.div
        className="glass-panel mx-auto max-w-xl px-7 py-9 sm:px-10 sm:py-11"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-xl font-bold sm:text-2xl">Welcome to Whibe.</h2>
        {FOUNDER_NOTE.map((paragraph) => (
          <p
            key={paragraph}
            className="mt-5 text-[15px] leading-[1.75] text-white sm:text-base sm:leading-8"
          >
            {paragraph}
          </p>
        ))}
        <p className="mt-6 text-base font-semibold leading-snug text-white sm:text-lg">
          {FOUNDER_TAGLINE}
        </p>
        <div className="mt-9 text-right">
          <p className="text-xs text-white/80 sm:text-sm">~ Founder</p>
          <p className="text-base font-bold text-white sm:text-lg">{content.founderName}</p>
        </div>
      </motion.div>
    </section>
  );
}