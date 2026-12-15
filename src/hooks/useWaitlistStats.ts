import { useCallback, useEffect, useState } from 'react';
import { fetchWaitlistStats } from '../api/waitlist.api';
import type { WaitlistPublicStats } from '../types/waitlist';

export function useWaitlistStats() {
  const [stats, setStats] = useState<WaitlistPublicStats | null>(null);

  const refresh = useCallback(() => {
    return fetchWaitlistStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { stats, refresh };
}