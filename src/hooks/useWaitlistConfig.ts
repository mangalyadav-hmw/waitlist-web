import { useEffect, useState } from 'react';
import { fetchWaitlistConfig } from '../api/waitlist.api';
import type { WaitlistPublicConfig } from '../types/waitlist';

export function useWaitlistConfig() {
  const [config, setConfig] = useState<WaitlistPublicConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchWaitlistConfig()
      .then((data) => {
        if (!cancelled) setConfig(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setConfig(null);
          setError(err instanceof Error ? err.message : 'Failed to load configuration');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => setAttempt((n) => n + 1);

  return { config, error, loading, retry };
}