/**
 * Whibe analytics — thin layer over the GTM dataLayer.
 *
 * - GTM (and through it GA4 + Microsoft Clarity) is injected into index.html at build time
 *   only when VITE_ENABLE_ANALYTICS=true and VITE_GTM_ID is a real container ID
 *   (see whibeAnalyticsHtml() in vite.config.ts).
 * - Google Consent Mode defaults are set in index.html before GTM loads; this module only
 *   sends consent *updates* when the visitor makes or changes a choice.
 * - Never pass names, phone numbers, emails, form contents, user IDs or tokens to any function here.
 *
 * Full GTM / GA4 / Clarity setup: docs/ANALYTICS.md
 */
import { env } from '../config/env';

type DataLayerEntry = Record<string, unknown> | IArguments;

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

/** Must match the key read by the inline consent script injected in vite.config.ts. */
export const CONSENT_STORAGE_KEY = 'whibe_analytics_consent';
export const OPEN_CONSENT_SETTINGS_EVENT = 'whibe:open-consent-settings';

export type ConsentChoice = 'granted' | 'denied';

export type AnalyticsEventName =
  | 'registration_cta_click'
  | 'waitlist_registration_success'
  | 'waitlist_registration_failure'
  | 'contact_cta_click'
  | 'download_app_click'
  | 'google_play_redirect'
  | 'app_store_redirect'
  | 'cta_click';

export interface AnalyticsEventParams {
  button_name?: string;
  button_location?: string;
  destination_type?: 'scroll' | 'form' | 'email' | 'external' | 'app_store' | 'google_play';
  form_type?: 'waitlist';
  registration_status?: 'registered' | 'already_registered';
  error_type?: 'validation' | 'network' | 'rejected' | 'server' | 'unknown';
  status_code?: number;
}

/**
 * Every parameter key we ever send. GTM merges dataLayer pushes into one state, so a key
 * from a previous event would leak into the next one; each push resets all of them.
 */
const PARAM_KEYS: (keyof AnalyticsEventParams | 'page_path')[] = [
  'button_name',
  'button_location',
  'destination_type',
  'form_type',
  'registration_status',
  'error_type',
  'status_code',
  'page_path',
];

export const analyticsEnabled = env.analyticsEnabled;

function push(entry: Record<string, unknown>): void {
  if (!analyticsEnabled) {
    if (import.meta.env.DEV) console.debug('[analytics:disabled]', entry);
    return;
  }
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(entry);
  } catch {
    // Analytics must never break the site.
  }
}

function currentPath(): string {
  return window.location.pathname + window.location.search;
}

// ---------------------------------------------------------------------------
// Page views
// ---------------------------------------------------------------------------

let lastPageViewHref: string | null = null;
let previousHref: string | null = null;

/**
 * Sends exactly one `whibe_virtual_page_view` per distinct URL. Call once on first render
 * and after every successful route change (if a router is ever added). Repeated calls for
 * the same URL (e.g. React StrictMode double effects) are ignored.
 *
 * GTM fires the single GA4 `page_view` event tag from this event — the GA4 Google tag has
 * send_page_view=false and enhanced-measurement history page views are off (docs/ANALYTICS.md).
 * page_location keeps any UTM parameters so GA4 attributes the session correctly.
 */
export function trackPageView(): void {
  const href = window.location.href;
  if (href === lastPageViewHref) return;

  const referrer = previousHref ?? document.referrer ?? '';
  lastPageViewHref = href;
  previousHref = href;

  push({
    event: 'whibe_virtual_page_view',
    page_location: href,
    page_path: currentPath(),
    page_title: document.title,
    page_referrer: referrer,
  });
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export function trackEvent(name: AnalyticsEventName, params: AnalyticsEventParams = {}): void {
  const entry: Record<string, unknown> = { event: name };
  for (const key of PARAM_KEYS) entry[key] = undefined;
  Object.assign(entry, params, { page_path: currentPath() });
  push(entry);
}

// ---------------------------------------------------------------------------
// Consent
// ---------------------------------------------------------------------------

export function getStoredConsent(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

/** Analytics cookies set on this site's domain by GA4 and Clarity. */
const ANALYTICS_COOKIE_PATTERN = /^(_ga($|_)|_gid$|_gat|_clck$|_clsk$)/;

function deleteAnalyticsCookies(): void {
  try {
    const names = document.cookie
      .split(';')
      .map((c) => c.split('=')[0]?.trim())
      .filter((n): n is string => !!n && ANALYTICS_COOKIE_PATTERN.test(n));
    if (names.length === 0) return;

    // Try the host and each parent domain (GA sets cookies on the top-level domain, e.g. .whibe.in).
    const parts = window.location.hostname.split('.');
    const domains = [''];
    for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join('.')}`);

    for (const name of names) {
      for (const domain of domains) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Records the visitor's choice and tells Google tags and Clarity. Withdrawing consent
 * (granted → denied) also removes existing GA4/Clarity cookies on this domain.
 */
export function setConsent(choice: ConsentChoice): void {
  const previous = getStoredConsent();
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Private mode etc. — choice still applies for this page view.
  }

  if (!analyticsEnabled) return;

  try {
    window.dataLayer = window.dataLayer || [];
    // Same shape as gtag(): Consent Mode only accepts the `arguments` form.
    const gtag =
      window.gtag ??
      function gtagShim() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
    gtag('consent', 'update', { analytics_storage: choice });

    // Clarity consent API (no-op if Clarity hasn't loaded or consent blocks it in GTM).
    window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: choice });
  } catch {
    // ignore
  }

  if (choice === 'denied' && previous === 'granted') deleteAnalyticsCookies();

  push({ event: 'whibe_consent_update', analytics_consent: choice });
}

/** Re-opens the consent banner (used by the footer "Cookie settings" link). */
export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_CONSENT_SETTINGS_EVENT));
}
