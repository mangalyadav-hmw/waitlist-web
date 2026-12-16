import { env } from '../config/env';

function buildUrl(path: string): string {
  const base = env.apiBaseUrl.replace(/\/$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}

async function parseJsonResponse<T>(response: Response): Promise<{
  success?: boolean;
  message?: string;
  data?: T;
}> {
  const text = await response.text();
  if (!text) {
    throw new ApiError('Empty response from server', response.status);
  }
  try {
    return JSON.parse(text) as { success?: boolean; message?: string; data?: T };
  } catch {
    const hint =
      text.trimStart().startsWith('<!') || text.includes('<html')
        ? ' Got HTML instead of JSON — nginx is not proxying /api to Connect :3000 (see deploy/NGINX.md).'
        : '';
    throw new ApiError(`Invalid response from server.${hint}`, response.status);
  }
}

export class ApiError extends Error {
  statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(networkErrorMessage(), 0);
  }

  const json = await parseJsonResponse<T>(response);

  if (!response.ok || json.success === false) {
    throw new ApiError(json.message ?? 'Request failed', response.status);
  }

  return json.data as T;
}

function networkErrorMessage(): string {
  if (import.meta.env.DEV) {
    return 'Unable to reach the API. Start Connect (port 3000) and refresh this page.';
  }
  return (
    'Unable to reach the API. The site may be pointing at the wrong API host or Connect may be ' +
    'blocking this origin (CORS). For same-server deploys, use VITE_API_BASE_URL=/api/v1, nginx proxy ' +
    '/api → Connect :3000, rebuild, and hard-refresh. See deploy/DEPLOY_BY_IP.md.'
  );
}

const REQUEST_TIMEOUT_MS = 15_000;

export async function apiGet<T>(path: string): Promise<T> {
  let response: Response;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(buildUrl(path), {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(networkErrorMessage(), 0);
  } finally {
    window.clearTimeout(timeout);
  }

  const json = await parseJsonResponse<T>(response);

  if (!response.ok || json.success === false) {
    throw new ApiError(json.message ?? 'Request failed', response.status);
  }

  return json.data as T;
}