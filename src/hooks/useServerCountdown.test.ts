import { renderHook, act } from '@testing-library/react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { useServerCountdown } from './useServerCountdown';

describe('useServerCountdown', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses server skew and never goes negative', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const serverTimeUtc = '2026-01-01T00:00:05.000Z';
    const launchAtUtc = '2026-01-01T00:00:10.000Z';

    const { result } = renderHook(() => useServerCountdown(serverTimeUtc, launchAtUtc, false));

    expect(result.current.seconds).toBeGreaterThanOrEqual(0);
    expect(result.current.totalMs).toBeGreaterThanOrEqual(0);

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(result.current.launched).toBe(true);
    expect(result.current.totalMs).toBe(0);
  });
});