export type WaitlistJoinStatus = 'REGISTERED' | 'ALREADY_REGISTERED';

export interface WaitlistPublicContent {
  heroHeadline: string;
  heroSubtitle: string;
  missionQuote: string;
  founderName: string;
  tagline: string;
  privacyPolicyUrl?: string;
  termsUrl?: string;
  supportEmail?: string;
}

export interface WaitlistPublicConfig {
  serverTimeUtc: string;
  launchAtUtc: string;
  launchTimezone: string;
  countdownVisible: boolean;
  registrationEnabled: boolean;
  content: WaitlistPublicContent;
  launched: boolean;
}

export interface ApiSuccess<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

export interface WaitlistJoinResult {
  status: WaitlistJoinStatus;
}

export interface WaitlistRecentJoiner {
  displayName: string;
  joinedAtUtc: string;
}

export interface WaitlistPublicStats {
  totalRegistrations: number;
  joinedLast24Hours: number;
  recentJoiners: WaitlistRecentJoiner[];
}

export interface JoinWaitlistPayload {
  fullName: string;
  mobileNumber: string;
  countryCode: string;
  marketingConsent: boolean;
  source: 'WEBSITE';
}