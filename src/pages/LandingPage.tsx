import { AnimatePresence } from 'framer-motion';
import { useRef, useState } from 'react';
import { ConsentBanner } from '../analytics/ConsentBanner';
import { Footer } from '../components/Footer';
import { HeroSection } from '../components/HeroSection';
import { JoinCelebration } from '../components/JoinCelebration';
import { MissionSection } from '../components/MissionSection';
import { RegistrationSuccess } from '../components/RegistrationSuccess';
import { SocialProofSection } from '../components/SocialProofSection';
import { WaitlistForm } from '../components/WaitlistForm';
import { WhatsComingSection } from '../components/WhatsComingSection';
import { env } from '../config/env';
import { useWaitlistConfig } from '../hooks/useWaitlistConfig';
import { useWaitlistStats } from '../hooks/useWaitlistStats';
import type { WaitlistJoinStatus } from '../types/waitlist';

export function LandingPage() {
  const formRef = useRef<HTMLElement>(null);
  const { config, error, loading, retry } = useWaitlistConfig();
  const { stats, refresh: refreshStats } = useWaitlistStats();
  // Test-only: replays the join celebration from the button at the bottom of the page.
  const [replaying, setReplaying] = useState(false);
  // Join flow: celebration plays over the page first; the form stays put underneath (no layout jump),
  // and only after it ends (page back at top) does the form swap to the success card.
  const [celebrating, setCelebrating] = useState<{ status: WaitlistJoinStatus; fullName: string } | null>(
    null,
  );
  const [success, setSuccess] = useState<{ status: WaitlistJoinStatus; fullName: string } | null>(
    null,
  );

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-center">
        <p className="text-lg text-white/80">Loading Whibe…</p>
      </div>
    );
  }

  if (error || !config) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="max-w-md text-lg text-red-100">
          {error ?? 'We could not load the waitlist configuration.'}
        </p>
        <p className="max-w-lg text-sm text-white/70">
          Local dev: run Connect on port 3000 (<code className="text-white/90">pnpm start:dev</code>{' '}
          in <code className="text-white/90">connect</code>), apply migrations if needed, then retry.
        </p>
        <button
          type="button"
          onClick={retry}
          className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[var(--color-whibe-deep)]"
        >
          Try again
        </button>
      </div>
    );
  }

  const content = config.content;
  const registrationClosed = !config.registrationEnabled;

  return (
    <div className="relative">
      <HeroSection
        content={content}
        onJoinClick={scrollToForm}
        serverTimeUtc={config.serverTimeUtc}
        launchAtUtc={config.launchAtUtc}
        launched={config.launched}
        countdownVisible={config.countdownVisible}
        launchTimezone={config.launchTimezone}
      />

      <MissionSection content={content} />

      <WhatsComingSection />

      <SocialProofSection stats={stats} />

      <section ref={formRef} id="waitlist" className="scroll-mt-8 px-4 py-16 sm:py-20">
        {success ? (
          <RegistrationSuccess status={success.status} fullName={success.fullName} />
        ) : registrationClosed ? (
          <div className="glass-panel mx-auto max-w-lg rounded-3xl p-8 text-center">
            <p className="text-lg font-medium">Waitlist registration is temporarily closed.</p>
          </div>
        ) : (
          <WaitlistForm
            privacyPolicyUrl={content.privacyPolicyUrl}
            onSuccess={(payload) => {
              setCelebrating(payload);
              void refreshStats();
            }}
          />
        )}
      </section>

      <Footer content={content} />

      <ConsentBanner privacyPolicyUrl={content.privacyPolicyUrl ?? env.privacyPolicyUrl} />
      <div className="flex justify-center pb-10">
        <button
          type="button"
          onClick={() => setReplaying(true)}
          className="rounded-full border border-white/60 px-6 py-2 text-sm font-medium text-white transition hover:bg-white/15"
        >
          Replay animation
        </button>
      </div>

      <AnimatePresence>
        {replaying && <JoinCelebration key="replay" firstName="friend" onDone={() => setReplaying(false)} />}
        {celebrating && (
          <JoinCelebration
            key="join"
            firstName={celebrating.fullName.split(' ')[0] || 'friend'}
            alreadyJoined={celebrating.status === 'ALREADY_REGISTERED'}
            onDone={() => {
              setSuccess(celebrating);
              setCelebrating(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}