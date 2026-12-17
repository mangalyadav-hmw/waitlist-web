import { motion } from 'framer-motion';
import { DISCOVER_INTEREST_TAGS, WHIBE_FEATURES } from '../data/whibeFeatures';
import { FeaturePhoneFrame } from './features/FeaturePhoneFrame';

export function WhatsComingSection() {
  return (
    <section className="px-4 py-14 sm:py-20" aria-labelledby="whats-coming-heading">
      <div className="mx-auto max-w-5xl text-center">
        <h2 id="whats-coming-heading" className="text-2xl font-bold sm:text-4xl">
          A first look inside...
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-white/90 sm:text-base">
          Here&apos;s what&apos;s waiting when the door opens.
        </p>
      </div>

      <motion.div
        className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2 sm:mt-10"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
      >
        {DISCOVER_INTEREST_TAGS.map((tag) => (
          <span
            key={tag}
            className="glass-inset rounded-full px-3 py-1 text-xs font-medium text-white"
          >
            {tag}
          </span>
        ))}
      </motion.div>

      <div className="mx-auto mt-12 flex max-w-6xl flex-col gap-10 sm:mt-14 sm:gap-12">
        {WHIBE_FEATURES.map((feature, index) => {
          const reverse = index % 2 === 1;
          return (
            <motion.article
              key={feature.id}
              className={`glass-panel feature-row ${reverse ? 'feature-row--reverse' : ''}`}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: index * 0.04 }}
            >
              <div className="feature-row__copy">
                {feature.eyebrow && (
                  <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] sm:text-base text-[var(--color-whibe-glow)]">
                    {feature.eyebrow}
                  </p>
                )}
                <h3 className="text-xl font-bold sm:text-2xl">{feature.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/95 sm:text-base">
                  {feature.description}
                </p>
                <ul className="mt-4 space-y-2">
                  {feature.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-white/90">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-whibe-glow)]"
                        aria-hidden
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="feature-row__visual">
                {feature.screens.map((screen) => (
                  <FeaturePhoneFrame key={screen.src} {...screen} />
                ))}
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}