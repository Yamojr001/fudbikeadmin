const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000/api/v1';

const ACCESS_TOKEN_KEY = 'fud_admin_access_token';
const REFRESH_TOKEN_KEY = 'fud_admin_refresh_token';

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
}

export function clearAdminTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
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

  if (res.status === 401 && token && !path.includes('/auth/')) {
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
