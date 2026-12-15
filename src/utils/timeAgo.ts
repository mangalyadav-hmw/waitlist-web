export function formatJoinedAgo(isoUtc: string, nowMs: number = Date.now()): string {
  const then = Date.parse(isoUtc);
  if (Number.isNaN(then)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - then) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  return `${diffDay}d ago`;
}

export function formatCount(count: number): string {
  return new Intl.NumberFormat('en-IN').format(count);
}