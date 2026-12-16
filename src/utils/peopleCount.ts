import { formatCount } from './timeAgo';

/** Marketing pages often round large totals (exact count stays in aria-label). */
const DISPLAY_ROUND_THRESHOLD = 10_000;

/** Singular/plural label for waitlist headcount (exact). */
export function formatPeopleCount(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 1) return '1 person';
  return `${formatCount(n)} people`;
}

/** Headline total — rounds down to thousands with "+" at scale. */
export function formatDisplayPeopleHeadline(count: number): { text: string; exact: number } {
  const exact = Math.max(0, Math.floor(count));
  if (exact >= DISPLAY_ROUND_THRESHOLD) {
    const rounded = Math.floor(exact / 1000) * 1000;
    return { text: `${formatCount(rounded)}+ people`, exact };
  }
  return { text: formatPeopleCount(exact), exact };
}

export function formatJoinedLast24Hours(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 0) return 'Be among the first to join today';
  if (n === 1) return '1 person joined in the last 24 hours';
  return `${formatCount(n)} people joined in the last 24 hours`;
}