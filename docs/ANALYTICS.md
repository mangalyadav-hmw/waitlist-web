# Whibe website analytics (GTM → GA4 + Microsoft Clarity)

Implements *Whibe Website Analytics – Complete Implementation & Verification Guide*.
GTM is the only tag installed in code. GA4 and Clarity are added **inside GTM** — never add
their scripts to React or `index.html`.

## 1. What the code does

| Piece | Where |
|---|---|
| Consent Mode defaults + official GTM snippets (head + `noscript`), injected at build time only when `VITE_ENABLE_ANALYTICS=true` and `VITE_GTM_ID` is a real ID | `vite.config.ts` → `whibeAnalyticsHtml()` |
| `dataLayer` helpers: page view, events, consent update/withdrawal | `src/analytics/analytics.ts` |
| Analytics opt-out panel, opened only from footer **Cookie settings** (no popup) | `src/analytics/ConsentBanner.tsx`, `Footer.tsx` |
| One page view on first load (site has no router) | `src/App.tsx` |
| CTA + conversion events | `HeroSection.tsx`, `WaitlistForm.tsx`, `Footer.tsx` |
| Clarity masking of the whole waitlist form (`data-clarity-mask="True"`) | `WaitlistForm.tsx` |

Local dev (`.env.development`: `VITE_ENABLE_ANALYTICS=false`) injects nothing; events are only
logged with `console.debug('[analytics:disabled]', …)`.

### Consent behaviour
- **No banner (business decision, 18 Dec 2026).** Default: `analytics_storage=granted`, all ad
  signals `denied`. GA4 and Clarity run for every visitor from the first page view.
- **Opt-out:** footer → Cookie settings opens a small panel. **Turn off** →
  `gtag('consent','update',{analytics_storage:'denied'})`, Clarity `consentv2` denied, existing
  `_ga*`, `_gid`, `_clck`, `_clsk` cookies deleted, choice stored in
  `localStorage['whibe_analytics_consent']` so later visits start denied. **Keep on** re-enables.
- Ad storage is always denied. If you later run Google Ads conversion tracking, revisit this
  and the banner wording.
- Decide the defaults with whoever owns privacy for Whibe (DPDP Act in India; GDPR if you target EU).

### dataLayer contract

`whibe_virtual_page_view` — `page_location`, `page_path`, `page_title`, `page_referrer`

| Event | Fired when | Parameters |
|---|---|---|
| `registration_cta_click` | Hero “Join the Waitlist” | `button_name=join_the_waitlist`, `button_location=hero`, `destination_type=form`, `page_path` |
| `waitlist_registration_success` | **After the API confirms** the join | `form_type=waitlist`, `registration_status=registered\|already_registered` |
| `waitlist_registration_failure` | Phone validation fails or API errors | `form_type=waitlist`, `error_type=validation\|network\|rejected\|server\|unknown`, `status_code` |
| `contact_cta_click` | Footer support email link | `button_name=support_email`, `button_location=footer`, `destination_type=email` |
| `download_app_click`, `google_play_redirect`, `app_store_redirect`, `cta_click` | Defined in `AnalyticsEventName`, **not wired yet** — the page has no app-store links. Call `trackEvent(...)` when they are added. | |

Every push resets all parameter keys, so values never leak from one event to the next.
No name, phone number, email, server message or form content is ever sent.

## Current setup (done 18 Dec 2026)

| Item | Value |
|---|---|
| GTM container | `GTM-TX74GZM3` (account *Whibe*, container *whibe.in*) — version 3 “Fix duplicate page_view” **live** (the Google tag sends the page_view; `GA4 - page_view` tag paused) |
| GA4 | account *Whibe*, property *Whibe Website* (India time, INR), web stream `https://whibe.in`, Measurement ID `G-BFRFM5800Z` |
| GA4 enhanced measurement | history-based page views **off**, form interactions **off**; scrolls, outbound clicks, site search, video, file downloads on |
| Clarity | project *Whibe Website*, ID `zuyuv3d8it`, masking **Balanced**; loaded as a Custom HTML tag in GTM that requires `analytics_storage` consent |
| GTM import file | `docs/gtm-container.json` (re-import with Admin → Import Container → Merge if the container is ever rebuilt) |

Still to do after the first production deploy:
- GA4 → Admin → Events → star `waitlist_registration_success` as a key event (GA4 only lists an event after it has been received once).
- Optional: Clarity → Settings → Setup → Google Analytics integration (needs you to grant Clarity access to GA4), IP blocking for the office.

## 2. Accounts (guide §3)

1. **GA4** — account *Whibe*, property *Whibe Website*, time zone India, currency INR, Web stream
   `https://whibe.in`. Copy the Measurement ID `G-…`.
   - Stream → Enhanced measurement → ⚙ **Page views → turn OFF “Page changes based on browser
     history events”** (we send page views ourselves). Keep scrolls / outbound clicks if wanted;
     turn **Form interactions OFF** (we track the form explicitly).
2. **GTM** — account *Whibe*, container *Whibe Website* (Web). Copy `GTM-…`.
3. **Clarity** — project *Whibe Website*, `https://whibe.in`, install via Google Tag Manager.
   Settings → Masking: **Balanced** or **Strict**. Settings → Setup → Google Analytics integration.
   Exclude your office IP. Clarity is not for sites aimed at under‑18s — confirm Whibe's audience.

## 3. GTM container configuration

**Variables** (Data Layer Variable, version 2) — names in quotes are the DLV keys:
`dlv - page_location` “page_location”, `dlv - page_path` “page_path”, `dlv - page_title` “page_title”,
`dlv - page_referrer` “page_referrer”, `dlv - button_name`, `dlv - button_location`,
`dlv - destination_type`, `dlv - form_type`, `dlv - registration_status`, `dlv - error_type`,
`dlv - status_code`.
Plus a Constant `const - GA4 ID` = your `G-…`.

**Triggers**
- `CE - virtual page view`: Custom Event, event name `whibe_virtual_page_view`.
- `CE - whibe events`: Custom Event, regex on, event name
  `^(registration_cta_click|waitlist_registration_success|waitlist_registration_failure|contact_cta_click|download_app_click|google_play_redirect|app_store_redirect|cta_click)$`
- Do **not** add a History Change trigger.

**Tags**
1. `GA4 - Google tag` — Google Tag, ID `{{const - GA4 ID}}`, no extra parameters. Trigger:
   **Initialization – All Pages**. **It sends the one page_view per load** (verified 18 Dec 2026:
   with `send_page_view=false` it still sent one, causing duplicates).
2. `GA4 - page_view` — GA4 Event from `whibe_virtual_page_view`. **Paused.** Only re-enable (and
   then make the Google tag stop auto page views) if the site gets client-side routes.
3. `GA4 - whibe events` — GA4 Event, event name `{{Event}}`, parameters `button_name`,
   `button_location`, `destination_type`, `form_type`, `registration_status`, `error_type`,
   `status_code`, `page_path` → DLVs. Trigger: `CE - whibe events`.
4. `Clarity` — the tag created by Clarity’s GTM integration (or the Clarity community template).
   Advanced settings → **Consent settings → Require additional consent: `analytics_storage`**.
   Trigger: All Pages.

Admin → Container settings → enable **Consent Overview**; check each tag’s consent column.

**GA4 → Admin → Events / Key events:** mark `waitlist_registration_success` as a key event
(optionally `registration_cta_click`). Admin → Custom definitions: add event-scoped custom
dimensions for `button_name`, `button_location`, `registration_status`, `error_type` if you want them
in reports.

## 4. Build & deploy

1. Put the real ID in `.env.production`: `VITE_GTM_ID=GTM-XXXXXXX` (`VITE_ENABLE_ANALYTICS=true` is
   already set). Docker: pass `VITE_ENABLE_ANALYTICS=true VITE_GTM_ID=GTM-…` to `docker compose build`.
2. Publish the GTM container (after Preview testing).
3. `npm run build` → check `dist/index.html` contains `googletagmanager.com/gtm.js?id=GTM-…`
   exactly once. If the ID is missing or a placeholder, the build prints
   `[whibe-analytics] … analytics NOT injected`.
4. Deploy as usual (`deploy/publish.sh` / `deploy/server-update.sh`).

## 5. UTM links (lowercase, one campaign name across platforms)

| Channel | URL |
|---|---|
| Instagram bio | `https://whibe.in/?utm_source=instagram&utm_medium=organic_social&utm_campaign=website_launch&utm_content=profile_bio` |
| Instagram story | `https://whibe.in/?utm_source=instagram&utm_medium=organic_social&utm_campaign=website_launch&utm_content=story_01` |
| Instagram ad | `https://whibe.in/?utm_source=instagram&utm_medium=paid_social&utm_campaign=launch_campaign&utm_content=ad_01` |
| Facebook ad | `https://whibe.in/?utm_source=facebook&utm_medium=paid_social&utm_campaign=launch_campaign&utm_content=ad_02` |
| WhatsApp | `https://whibe.in/?utm_source=whatsapp&utm_medium=messaging&utm_campaign=website_launch` |
| LinkedIn | `https://whibe.in/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=website_launch&utm_content=company_post_01` |
| YouTube | `https://whibe.in/?utm_source=youtube&utm_medium=organic_video&utm_campaign=website_launch&utm_content=video_01` |
| Google Ads | Link GA4 ↔ Google Ads and use auto-tagging; manual fallback `?utm_source=google&utm_medium=cpc&utm_campaign=brand_campaign` |

The app never strips query parameters, so UTMs reach GA4 in `page_location` on the first page view.

## 6. Verification checklist (guide §10) — record evidence for each

Verified live on 18 Dec 2026: one `page_view` per load with UTMs in `dl` (facebook/whatsapp/instagram
test links), `registration_cta_click` with button params, `_ga`/`_ga_BFRFM5800Z` and Clarity
`_clck`/`_clsk` cookies, hits to `google-analytics.com/g/collect` and `q.clarity.ms/collect`.

- [ ] **GTM Preview** on https://whibe.in: one container, `whibe_virtual_page_view` → `GA4 - page_view` fires once.
- [ ] **GA4 DebugView**: exactly one `page_view` on load, correct path/title, no duplicates.
- [ ] Consent: no popup on load; Preview’s Consent tab shows `analytics_storage=granted`, Clarity fires; footer Cookie settings → Turn off → denied, `_ga`/`_clck` cookies gone, next reload Clarity does not fire.
- [ ] Hero CTA → one `registration_cta_click`.
- [ ] Successful join → one `waitlist_registration_success` (`registered`); same number again → `already_registered`.
- [ ] Invalid number / API down → `waitlist_registration_failure` with no personal data in the payload.
- [ ] Footer support email → `contact_cta_click`.
- [ ] UTM tests (`utm_campaign=analytics_test`) for Instagram, Facebook, WhatsApp; clean URL → Direct.
- [ ] Clarity: recording appears, form fields masked, Network shows `clarity.ms/collect`.
- [ ] `npm run dev` → no requests to googletagmanager.com / clarity.ms.
- [ ] `npm run build` passes; site works with an ad blocker (analytics failures never block the form).
