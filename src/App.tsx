import { useEffect } from 'react';
import { trackPageView } from './analytics/analytics';
import { LandingPage } from './pages/LandingPage';

export default function App() {
  // Single-page site with no router: one page view on first load (deduplicated, StrictMode-safe).
  // If a router is added later, call trackPageView() after each successful route change instead.
  useEffect(() => {
    trackPageView();
  }, []);

  return <LandingPage />;
}