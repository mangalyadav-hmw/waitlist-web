import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Keep in sync with src/config/env.ts.
function isValidGtmId(id: string): boolean {
  return /^GTM-[A-Z0-9]{4,12}$/.test(id) && id !== 'GTM-XXXXXXX'
}

/**
 * Injects Google Consent Mode defaults + the official GTM container snippets into index.html,
 * only when VITE_ENABLE_ANALYTICS=true and VITE_GTM_ID is set (production). Local dev gets
 * no tags. GA4 and Microsoft Clarity are configured inside GTM — see docs/ANALYTICS.md.
 */
function whibeAnalyticsHtml(): Plugin {
  let gtmId = ''
  let enabled = false

  return {
    name: 'whibe-analytics-html',
    configResolved(config) {
      const flag = String(config.env.VITE_ENABLE_ANALYTICS ?? '').trim()
      gtmId = String(config.env.VITE_GTM_ID ?? '').trim()
      enabled = flag === 'true' && isValidGtmId(gtmId)
      if (flag === 'true' && !enabled) {
        config.logger.warn(
          `[whibe-analytics] VITE_ENABLE_ANALYTICS=true but VITE_GTM_ID ("${gtmId}") is not a real GTM container ID — analytics NOT injected.`,
        )
      }
    },
    transformIndexHtml(html) {
      if (!enabled) return html

      // Consent defaults MUST run before GTM. Analytics is ON by default (no banner); it is only
      // denied if the visitor opted out via footer "Cookie settings" (same key as src/analytics/analytics.ts).
      const head = `
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      (function () {
        var stored = null;
        try { stored = window.localStorage.getItem('whibe_analytics_consent'); } catch (e) {}
        gtag('consent', 'default', {
          analytics_storage: stored === 'denied' ? 'denied' : 'granted',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          functionality_storage: 'granted',
          security_storage: 'granted',
          wait_for_update: 500
        });
        gtag('set', 'ads_data_redaction', true);
      })();
    </script>
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${gtmId}');</script>
    <!-- End Google Tag Manager -->`

      const body = `
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->`

      // Right after <meta charset> so the charset stays within the first 1024 bytes.
      const withHead = /<meta charset="UTF-8"\s*\/?>/i.test(html)
        ? html.replace(/(<meta charset="UTF-8"\s*\/?>)/i, `$1${head}`)
        : html.replace(/<head>/i, `<head>${head}`)
      return withHead.replace(/<body>/i, `<body>${body}`)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), whibeAnalyticsHtml()],
  server: {
    host: true, // listen on 0.0.0.0 — share http://<your-LAN-IP>:5173 with teammates
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
})