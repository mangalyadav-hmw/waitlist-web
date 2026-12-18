import { useEffect, useState } from 'react';
import {
  analyticsEnabled,
  getStoredConsent,
  OPEN_CONSENT_SETTINGS_EVENT,
  setConsent,
  type ConsentChoice,
} from './analytics';

interface Props {
  privacyPolicyUrl?: string;
}

/**
 * Minimal analytics-consent banner. Shown until the visitor chooses; re-opened from the
 * footer "Cookie settings" link so consent can be changed or withdrawn at any time.
 * Renders nothing when analytics is disabled (local dev, or no GTM ID configured).
 */
export function ConsentBanner({ privacyPolicyUrl }: Props) {
  const [open, setOpen] = useState(() => analyticsEnabled && getStoredConsent() === null);
  const [current, setCurrent] = useState<ConsentChoice | null>(() => getStoredConsent());

  useEffect(() => {
    const reopen = () => {
      setCurrent(getStoredConsent());
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_SETTINGS_EVENT, reopen);
  }, []);

  if (!analyticsEnabled || !open) return null;

  const choose = (choice: ConsentChoice) => {
    setConsent(choice);
    setCurrent(choice);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="glass-panel mx-auto flex max-w-3xl flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6">
        <p className="text-sm leading-relaxed text-white/90">
          We use analytics cookies (Google Analytics and Microsoft Clarity) to understand how people find and
          use this page. We never send your name or phone number.{' '}
          {privacyPolicyUrl && (
            <a href={privacyPolicyUrl} className="underline underline-offset-2 hover:text-white">
              Privacy Policy
            </a>
          )}
          {current && (
            <span className="mt-1 block text-xs text-white/65">
              Current choice: {current === 'granted' ? 'accepted' : 'rejected'}.
            </span>
          )}
        </p>
        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => choose('denied')}
            className="rounded-full border border-white/60 px-5 py-2 text-sm font-medium text-white transition hover:bg-white/15"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => choose('granted')}
            className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-[var(--color-whibe-ocean)] transition hover:bg-[var(--color-whibe-teal)] hover:text-white"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
