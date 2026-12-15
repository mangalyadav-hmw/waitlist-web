import { describe, expect, it } from 'vitest';
import { formatJoinedAgo } from './timeAgo';

describe('formatJoinedAgo', () => {
  const now = Date.parse('2026-12-15T12:00:00.000Z');

  it('returns Just now for sub-minute', () => {
    expect(formatJoinedAgo('2026-12-15T11:59:30.000Z', now)).toBe('Just now');
  });

  it('returns hours and yesterday', () => {
    expect(formatJoinedAgo('2026-12-15T10:00:00.000Z', now)).toBe('2h ago');
    expect(formatJoinedAgo('2026-12-14T12:00:00.000Z', now)).toBe('Yesterday');
  });
});