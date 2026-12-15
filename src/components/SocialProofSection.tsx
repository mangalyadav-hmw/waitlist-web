import { motion } from 'framer-motion';
import type { WaitlistPublicStats } from '../types/waitlist';
import { formatCount, formatJoinedAgo } from '../utils/timeAgo';

const AVATAR_COLORS = ['#5ecfb8', '#7aa8c9', '#f5c542', '#9b6dff', '#e76f8a', '#457b9d'];

function InitialAvatar({ name, index }: { name: string; index: number }) {
  const initial = name.trim().charAt(0).toUpperCase() || 'W';
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-[#0b3d48] ring-2 ring-white/30"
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

/** Figma "Seen by" / join activity — anonymized waitlist signups */
export function SocialProofSection({ stats }: Props) {
  if (!stats || stats.totalRegistrations === 0) return null;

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
          <p className="mt-1 text-sm font-medium text-white/85">
            <span className="text-2xl font-bold text-white">{formatCount(stats.totalRegistrations)}</span>
            {' '}people and counting
          </p>
          <p className="mt-1 text-xs text-white/65">Recent joiners — same energy as Seen by in the app</p>
        </div>
        {stats.recentJoiners.length > 0 && (
          <ul className="divide-y divide-white/10">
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
      </motion.div>
    </section>
  );
}