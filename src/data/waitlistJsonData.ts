import { ApiError } from '../api/http';
import type {
  JoinWaitlistPayload,
  WaitlistJoinResult,
  WaitlistPublicConfig,
  WaitlistPublicStats,
  WaitlistRecentJoiner,
} from '../types/waitlist';
import waitlistJson from './waitlist.json';

const STORAGE_KEY = 'whibe_waitlist_json_registrations';
const RECENT_JOINERS_LIMIT = 8;
const DAY_MS = 24 * 60 * 60 * 1000;

interface WaitlistJsonFile {
  config: Omit<WaitlistPublicConfig, 'serverTimeUtc' | 'launched'>;
  stats: WaitlistPublicStats;
}

interface StoredRegistration {
  fullName: string;
  mobileNumber: string;
  joinedAtUtc: string;
}

const fileData = waitlistJson as WaitlistJsonFile;

function anonymizeDisplayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Whibe member';
  const first = parts[0];
  if (parts.length === 1) {
    return first.length <= 2 ? `${first}***` : `${first.slice(0, 1)}***`;
  }
  const lastInitial = parts[parts.length - 1].slice(0, 1).toUpperCase();
  return `${first} ${lastInitial}.`;
}

function readStoredRegistrations(): StoredRegistration[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((row): row is StoredRegistration => {
      if (!row || typeof row !== 'object') return false;
      const item = row as StoredRegistration;
      return (
        typeof item.fullName === 'string' &&
        typeof item.mobileNumber === 'string' &&
        typeof item.joinedAtUtc === 'string'
      );
    });
  } catch {
    return [];
  }
}

function writeStoredRegistrations(rows: StoredRegistration[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

export function getWaitlistJsonConfig(nowMs = Date.now()): WaitlistPublicConfig {
  const launchMs = Date.parse(fileData.config.launchAtUtc);
  return {
    ...fileData.config,
    content: { ...fileData.config.content },
    serverTimeUtc: new Date(nowMs).toISOString(),
    launched: Number.isFinite(launchMs) && nowMs >= launchMs,
  };
}

export function getWaitlistJsonStats(nowMs = Date.now()): WaitlistPublicStats {
  const stored = readStoredRegistrations();
  const storedJoiners: WaitlistRecentJoiner[] = stored
    .slice()
    .reverse()
    .map((row) => ({
      displayName: anonymizeDisplayName(row.fullName),
      joinedAtUtc: row.joinedAtUtc,
    }));
  const recentJoiners = [...storedJoiners, ...fileData.stats.recentJoiners].slice(
    0,
    RECENT_JOINERS_LIMIT,
  );
  const joinedLast24Hours =
    fileData.stats.joinedLast24Hours +
    stored.filter((row) => nowMs - Date.parse(row.joinedAtUtc) <= DAY_MS).length;

  return {
    totalRegistrations: fileData.stats.totalRegistrations + stored.length,
    joinedLast24Hours,
    recentJoiners,
  };
}

export function joinWaitlistFromJson(payload: JoinWaitlistPayload): WaitlistJoinResult {
  if (!fileData.config.registrationEnabled) {
    throw new ApiError('Waitlist registration is closed', 400);
  }

  const stored = readStoredRegistrations();
  if (stored.some((row) => row.mobileNumber === payload.mobileNumber)) {
    return { status: 'ALREADY_REGISTERED' };
  }

  stored.push({
    fullName: payload.fullName.trim(),
    mobileNumber: payload.mobileNumber,
    joinedAtUtc: new Date().toISOString(),
  });
  writeStoredRegistrations(stored);
  return { status: 'REGISTERED' };
}
