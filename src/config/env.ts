const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

if (!apiBaseUrl?.trim()) {
  console.warn('VITE_API_BASE_URL is not set; API calls will fail until configured.');
}

export const env = {
  apiBaseUrl: (apiBaseUrl ?? 'http://localhost:3000/api/v1').replace(/\/$/, ''),
  privacyPolicyUrl: (import.meta.env.VITE_PRIVACY_POLICY_URL as string | undefined)?.trim(),
  termsUrl: (import.meta.env.VITE_TERMS_URL as string | undefined)?.trim(),
} as const;