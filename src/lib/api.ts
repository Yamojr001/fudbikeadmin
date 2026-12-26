export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000/api/v1';
const API_BASE = API_BASE_URL;

const ACCESS_TOKEN_KEY = 'fud_admin_access_token';
const REFRESH_TOKEN_KEY = 'fud_admin_refresh_token';
const LAST_ACTIVITY_KEY = 'fud_admin_last_activity';

/** Staff sessions survive page refreshes and end after 2 hours without user activity. */
export const ADMIN_IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000;

export function touchAdminActivity(now: number = Date.now()): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
}

export function getLastAdminActivity(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(LAST_ACTIVITY_KEY);
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * True when a stored session has been idle for longer than the timeout.
 * A session with no recorded activity (e.g. created before this feature) counts as active
 * and is stamped on first load so it gets a full 2 hours.
 */
export function isAdminSessionIdle(now: number = Date.now()): boolean {
  const last = getLastAdminActivity();
  if (last === null) return false;
  return now - last > ADMIN_IDLE_TIMEOUT_MS;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: 'SUPER_ADMIN' | 'SECURITY' | 'STUDENT' | 'BIKER';
  status: string;
}

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function saveAdminTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  if (getLastAdminActivity() === null) touchAdminActivity();
}

export function clearAdminTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(LAST_ACTIVITY_KEY);
}

export function resolveApiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('/api/v1')) {
    const origin = API_BASE.replace(/\/api\/v1\/?$/, '');
    return `${origin}${path}`;
  }
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

let refreshInFlight: Promise<string | null> | null = null;

async function performRefreshToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return null;

  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) {
    clearAdminTokens();
    return null;
  }
  const body = (await res.json()) as { accessToken: string; refreshToken: string };
  saveAdminTokens(body.accessToken, body.refreshToken);
  return body.accessToken;
}

/**
 * Coalesces concurrent 401 token refreshes into a single in-flight request so parallel
 * Promise.all fetches never trigger backend refresh-token reuse revocation.
 */
export function tryRefreshToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = performRefreshToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { rawText?: boolean } = {},
): Promise<T> {
  const token = getStoredAccessToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res = await fetch(resolveApiUrl(path), { ...options, headers });

  // /auth/me must also refresh an expired 15-minute access token; otherwise a page reload logs staff out.
  const isCredentialEndpoint = /\/auth\/(email|refresh|google|pin|logout)/.test(path);
  if (res.status === 401 && token && !isCredentialEndpoint) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      headers.set('Authorization', `Bearer ${refreshed}`);
      res = await fetch(resolveApiUrl(path), { ...options, headers });
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(errBody.message)) message = errBody.message.join(', ');
      else if (typeof errBody.message === 'string') message = errBody.message;
    } catch {
      // Keep default status message
    }
    throw new Error(message);
  }

  if (options.rawText) {
    return (await res.text()) as unknown as T;
  }

  return (await res.json()) as T;
}
