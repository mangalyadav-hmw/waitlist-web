import { analyticsEnabled, openConsentSettings, trackEvent } from '../analytics/analytics';
import { env } from '../config/env';
import type { WaitlistPublicContent } from '../types/waitlist';
import { WhibeWordmark } from './ui/WhibeWordmark';

interface Props {
  content: WaitlistPublicContent;
}

export function Footer({ content }: Props) {
  const privacy = content.privacyPolicyUrl ?? env.privacyPolicyUrl ?? '#privacy';
  const terms = content.termsUrl ?? env.termsUrl ?? '#terms';
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 px-4 py-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 text-center sm:flex-row sm:justify-between sm:text-left">
        <WhibeWordmark size="compact" />
        <nav className="flex flex-wrap items-center justify-center gap-4 text-sm text-white/75">
          <a href={privacy} className="hover:text-white">
            Privacy Policy
          </a>
          <a href={terms} className="hover:text-white">
            Terms &amp; Conditions
          </a>
          {content.supportEmail && (
            <a
              href={`mailto:${content.supportEmail}`}
              className="hover:text-white"
              onClick={() =>
                trackEvent('contact_cta_click', {
                  button_name: 'support_email',
                  button_location: 'footer',
                  destination_type: 'email',
                })
              }
            >
              {content.supportEmail}
            </a>
          )}
          {analyticsEnabled && (
            <button type="button" onClick={openConsentSettings} className="hover:text-white">
              Cookie settings
            </button>
          )}
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-5xl text-center text-xs text-white/55">
        © {year} Whibe. All rights reserved.
      </p>
    </footer>
  );
}