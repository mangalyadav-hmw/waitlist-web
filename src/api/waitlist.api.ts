import type {
  JoinWaitlistPayload,
  WaitlistJoinResult,
  WaitlistPublicConfig,
  WaitlistPublicStats,
} from '../types/waitlist';
import { apiGet, apiPost } from './http';

export function fetchWaitlistConfig(): Promise<WaitlistPublicConfig> {
  return apiGet<WaitlistPublicConfig>('/public/waitlist/config');
}

export function fetchWaitlistStats(): Promise<WaitlistPublicStats> {
  return apiGet<WaitlistPublicStats>('/public/waitlist/stats');
}

export function joinWaitlist(payload: JoinWaitlistPayload): Promise<WaitlistJoinResult> {
  return apiPost<WaitlistJoinResult>('/public/waitlist', payload);
}