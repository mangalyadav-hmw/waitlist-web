import { useEffect, useMemo, useState } from 'react';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  launched: boolean;
}

function computeRemaining(launchMs: number, nowMs: number): CountdownParts {
  const totalMs = launchMs - nowMs;
  if (totalMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, launched: true };
  }
  const totalSeconds = Math.floor(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs, launched: false };
}

/**
 * Countdown anchored to server time: skew = serverNow - clientNow at fetch time.
 */
export function useServerCountdown(
  serverTimeUtc: string | undefined,
  launchAtUtc: string | undefined,
  launchedFlag?: boolean,
): CountdownParts {
  const skewMs = useMemo(() => {
    if (!serverTimeUtc) return 0;
    return Date.parse(serverTimeUtc) - Date.now();
  }, [serverTimeUtc]);

  const launchMs = useMemo(() => {
    if (!launchAtUtc) return 0;
    return Date.parse(launchAtUtc);
  }, [launchAtUtc]);

  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (launchedFlag) return undefined;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [launchedFlag, launchMs]);

  return useMemo(() => {
    void tick;
    if (launchedFlag) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, launched: true };
    }
    if (!launchMs) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, launched: false };
    }
    const authoritativeNow = Date.now() + skewMs;
    return computeRemaining(launchMs, authoritativeNow);
  }, [tick, skewMs, launchMs, launchedFlag]);
}