import { beforeEach, describe, expect, it } from 'vitest';
import {
  getWaitlistJsonConfig,
  getWaitlistJsonStats,
  joinWaitlistFromJson,
} from './waitlistJsonData';

describe('waitlist JSON data', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns config with a live server clock and launch flag', () => {
    const now = Date.parse('2026-12-25T08:00:00.000Z');
    const config = getWaitlistJsonConfig(now);
    expect(config.serverTimeUtc).toBe('2026-12-25T08:00:00.000Z');
    expect(config.launchAtUtc).toBe('2027-03-01T04:30:00.000Z');
    expect(config.content.founderName).toBe('Mann Patel');
    expect(config.launched).toBe(false);
    expect(config.registrationEnabled).toBe(true);
  });

  it('returns stats from the JSON file', () => {
    const stats = getWaitlistJsonStats();
    expect(stats.totalRegistrations).toBe(1);
    expect(stats.recentJoiners[0]?.displayName).toBe('Mann P.');
  });

  it('registers a new number and treats a repeat as already registered', () => {
    const payload = {
      fullName: 'Jaimin Shah',
      mobileNumber: '+919876543210',
      countryCode: '+91',
      marketingConsent: false,
      source: 'WEBSITE' as const,
    };

    expect(joinWaitlistFromJson(payload)).toEqual({ status: 'REGISTERED' });
    expect(joinWaitlistFromJson(payload)).toEqual({ status: 'ALREADY_REGISTERED' });

    const stats = getWaitlistJsonStats();
    expect(stats.totalRegistrations).toBe(2);
    expect(stats.recentJoiners[0]?.displayName).toBe('Jaimin S.');
  });
});
