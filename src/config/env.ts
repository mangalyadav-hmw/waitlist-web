const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

if (!apiBaseUrl?.trim() && import.meta.env.DEV) {
  console.warn('VITE_API_BASE_URL is not set; using http://localhost:3000/api/v1 for dev.');
}

const defaultApiBaseUrl = import.meta.env.DEV
  ? 'http://localhost:3000/api/v1'
  : '/api/v1';

// Keep in sync with isValidGtmId() in vite.config.ts.
const gtmId = ((import.meta.env.VITE_GTM_ID as string | undefined) ?? '').trim();
const gtmIdValid = /^GTM-[A-Z0-9]{4,12}$/.test(gtmId) && gtmId !== 'GTM-XXXXXXX';

export const env = {
  apiBaseUrl: (apiBaseUrl ?? defaultApiBaseUrl).replace(/\/$/, ''),
  privacyPolicyUrl: (import.meta.env.VITE_PRIVACY_POLICY_URL as string | undefined)?.trim(),
  termsUrl: (import.meta.env.VITE_TERMS_URL as string | undefined)?.trim(),
  /** True only when VITE_ENABLE_ANALYTICS=true and a real GTM container ID is set. */
  analyticsEnabled: import.meta.env.VITE_ENABLE_ANALYTICS === 'true' && gtmIdValid,
  /** When true, waitlist config/stats/join come from src/data/waitlist.json instead of Connect. */
  useWaitlistJson:
    String(import.meta.env.VITE_USE_WAITLIST_JSON ?? '').trim().toLowerCase() === 'true',
} as const;