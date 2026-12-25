import { env } from '../config/env';
import {
  getWaitlistJsonConfig,
  getWaitlistJsonStats,
  joinWaitlistFromJson,
} from '../data/waitlistJsonData';
import type {
  JoinWaitlistPayload,
  WaitlistJoinResult,
  WaitlistPublicConfig,
  WaitlistPublicStats,
} from '../types/waitlist';
import { apiGet, apiPost } from './http';

export function fetchWaitlistConfig(): Promise<WaitlistPublicConfig> {
  if (env.useWaitlistJson) {
    return Promise.resolve(getWaitlistJsonConfig());
  }
  return apiGet<WaitlistPublicConfig>('/public/waitlist/config');
}

export function fetchWaitlistStats(): Promise<WaitlistPublicStats> {
  if (env.useWaitlistJson) {
    return Promise.resolve(getWaitlistJsonStats());
  }
  return apiGet<WaitlistPublicStats>('/public/waitlist/stats');
}

export function joinWaitlist(payload: JoinWaitlistPayload): Promise<WaitlistJoinResult> {
  if (env.useWaitlistJson) {
    try {
      return Promise.resolve(joinWaitlistFromJson(payload));
    } catch (err: unknown) {
      return Promise.reject(err);
    }
  }
  return apiPost<WaitlistJoinResult>('/public/waitlist', payload);
}