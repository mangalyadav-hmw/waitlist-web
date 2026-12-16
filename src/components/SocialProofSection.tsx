import { motion } from 'framer-motion';
import type { WaitlistPublicStats } from '../types/waitlist';
import { formatJoinedAgo } from '../utils/timeAgo';
import {
  formatDisplayPeopleHeadline,
  formatJoinedLast24Hours,
  formatPeopleCount,
} from '../utils/peopleCount';

const AVATAR_COLORS = ['#5ecfb8', '#7aa8c9', '#f5c542', '#9b6dff', '#e76f8a', '#457b9d'];
const FACEPILE_MAX = 5;

function InitialAvatar({
  name,
  index,
  size = 'md',
}: {
  name: string;
  index: number;
  size?: 'md' | 'sm';
}) {
  const initial = name.trim().charAt(0).toUpperCase() || 'W';
  const sizeClass = size === 'sm' ? 'h-8 w-8 text-xs ring-[1.5px]' : 'h-9 w-9 text-sm ring-2';
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-[#0b3d48] ring-white/30 ${sizeClass}`}
      style={{ backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
      aria-hidden
    >
      {initial}
    </span>
  );
}

interface Props {
  stats: WaitlistPublicStats | null;
}

export function SocialProofSection({ stats }: Props) {
  if (!stats || stats.totalRegistrations === 0) return null;

  const total = stats.totalRegistrations;
  const shown = stats.recentJoiners.length;
  const showNames = shown > 0;
  const headline = formatDisplayPeopleHeadline(total);
  const facepile = stats.recentJoiners.slice(0, FACEPILE_MAX);
  const facepileOverflow = Math.max(0, total - FACEPILE_MAX);

  return (
    <section className="px-4 py-10 sm:py-12" aria-label="Waitlist activity">
      <motion.div
        className="glass-panel mx-auto max-w-xl overflow-hidden p-0"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
      >
        <div className="border-b border-white/15 bg-white/10 px-5 py-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/55">On the waitlist</p>
          <p
            className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl"
            aria-label={`${formatPeopleCount(headline.exact)} on the waitlist`}
          >
            {headline.text}
          </p>
          <p className="mt-2 text-sm font-medium text-[var(--color-whibe-glow)]">
            {formatJoinedLast24Hours(stats.joinedLast24Hours ?? 0)}
          </p>

          {!showNames && total < 50 && (
            <p className="mt-3 text-xs leading-relaxed text-white/65">
              We&apos;ll show recent joiners here after we reach 50 signups — until then, only the live
              count is public.
            </p>
          )}

          {showNames && facepile.length > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {facepile.map((row, index) => (
                  <InitialAvatar
                    key={`fp-${row.joinedAtUtc}`}
                    name={row.displayName}
                    index={index}
                    size="sm"
                  />
                ))}
                {facepileOverflow > 0 && (
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[10px] font-semibold text-white ring-[1.5px] ring-white/30"
                    title={`${facepileOverflow} more`}
                  >
                    +{facepileOverflow > 99 ? '99' : facepileOverflow}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/65">
                {total > shown
                  ? `Showing ${shown} of ${formatPeopleCount(total)} — most recent first`
                  : `Everyone on the waitlist — most recent first`}
              </p>
            </div>
          )}
        </div>

        {showNames && (
          <ul className="max-h-[22rem] divide-y divide-white/10 overflow-y-auto">
            {stats.recentJoiners.map((row, index) => (
              <li
                key={`${row.joinedAtUtc}-${index}`}
                className="flex items-center gap-3 px-5 py-3.5 sm:px-6"
              >
                <InitialAvatar name={row.displayName} index={index} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{row.displayName} joined</p>
                </div>
                <time className="shrink-0 text-xs text-white/55" dateTime={row.joinedAtUtc}>
                  {formatJoinedAgo(row.joinedAtUtc)}
                </time>
              </li>
            ))}
          </ul>
        )}

        <p className="border-t border-white/10 px-5 py-3 text-[11px] leading-relaxed text-white/50 sm:px-6">
          Display names are abbreviated for privacy. Activity reflects real waitlist signups from our
          servers, not placeholders.
        </p>
      </motion.div>
    </section>
  );
}