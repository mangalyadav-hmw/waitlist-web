const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

if (!apiBaseUrl?.trim() && import.meta.env.DEV) {
  console.warn('VITE_API_BASE_URL is not set; using http://localhost:3000/api/v1 for dev.');
}

const defaultApiBaseUrl = import.meta.env.DEV
  ? 'http://localhost:3000/api/v1'
  : '/api/v1';

export const env = {
  apiBaseUrl: (apiBaseUrl ?? defaultApiBaseUrl).replace(/\/$/, ''),
  privacyPolicyUrl: (import.meta.env.VITE_PRIVACY_POLICY_URL as string | undefined)?.trim(),
  termsUrl: (import.meta.env.VITE_TERMS_URL as string | undefined)?.trim(),
} as const;