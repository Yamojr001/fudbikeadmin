import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_IDLE_TIMEOUT_MS,
  isAdminSessionIdle,
  resolveApiUrl,
  touchAdminActivity,
  tryRefreshToken,
} from '../api';
import { formatKoboToNaira, formatTimestamp } from '../format';

test('formatKoboToNaira formats integer kobo amounts accurately without float drift', () => {
  assert.equal(formatKoboToNaira(0), '₦0');
  assert.equal(formatKoboToNaira(1000), '₦10');
  assert.equal(formatKoboToNaira(350), '₦3.50');
  assert.equal(formatKoboToNaira(150), '₦1.50');
  assert.equal(formatKoboToNaira(20000), '₦200');
  assert.equal(formatKoboToNaira(1250000), '₦12,500');
  assert.equal(formatKoboToNaira(-1000), '-₦10');
});

test('formatTimestamp safely formats ISO timestamps and empty values', () => {
  assert.equal(formatTimestamp(null), '—');
  assert.equal(formatTimestamp(undefined), '—');
  assert.equal(formatTimestamp('not-a-date'), 'not-a-date');
  const formatted = formatTimestamp('2026-12-22T07:00:00.000Z');
  assert.ok(formatted.length > 0 && formatted !== '—');
});

test('resolveApiUrl normalizes API routes, signed /api/v1 file links, and full URLs', () => {
  assert.equal(
    resolveApiUrl('https://cdn.fudbike.edu.ng/doc.png'),
    'https://cdn.fudbike.edu.ng/doc.png',
  );
  assert.equal(
    resolveApiUrl('/api/v1/files/biker-nin%2Ftest.png?expires=123&sig=abc'),
    'http://127.0.0.1:4000/api/v1/files/biker-nin%2Ftest.png?expires=123&sig=abc',
  );
  assert.equal(
    resolveApiUrl('/admin/finance/settlement'),
    'http://127.0.0.1:4000/api/v1/admin/finance/settlement',
  );
});

test('tryRefreshToken coalesces parallel 401 refresh calls into one single request', async () => {
  const store = new Map<string, string>([['fud_admin_refresh_token', 'rt-initial']]);
  let fetchCount = 0;

  const origWindow = (globalThis as Record<string, unknown>).window;
  const origFetch = globalThis.fetch;

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  };
  globalThis.fetch = (async () => {
    fetchCount += 1;
    await new Promise((r) => setTimeout(r, 25));
    return {
      ok: true,
      json: async () => ({ accessToken: 'new-access-jwt', refreshToken: 'rt-rotated' }),
    } as Response;
  }) as typeof fetch;

  try {
    const [a, b, c] = await Promise.all([
      tryRefreshToken(),
      tryRefreshToken(),
      tryRefreshToken(),
    ]);
    assert.equal(fetchCount, 1);
    assert.equal(a, 'new-access-jwt');
    assert.equal(b, 'new-access-jwt');
    assert.equal(c, 'new-access-jwt');
    assert.equal(store.get('fud_admin_refresh_token'), 'rt-rotated');
  } finally {
    (globalThis as Record<string, unknown>).window = origWindow;
    globalThis.fetch = origFetch;
  }
});

test('admin session stays signed in across reloads and expires only after 2 hours idle', () => {
  const store = new Map<string, string>();
  const origWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  };

  try {
    const t0 = 1_800_000_000_000;
    // No recorded activity yet (legacy session) is treated as active
    assert.equal(isAdminSessionIdle(t0), false);

    touchAdminActivity(t0);
    assert.equal(isAdminSessionIdle(t0 + 30 * 60 * 1000), false);
    assert.equal(isAdminSessionIdle(t0 + ADMIN_IDLE_TIMEOUT_MS), false);
    assert.equal(isAdminSessionIdle(t0 + ADMIN_IDLE_TIMEOUT_MS + 1), true);

    // Fresh activity resets the idle clock
    touchAdminActivity(t0 + ADMIN_IDLE_TIMEOUT_MS);
    assert.equal(isAdminSessionIdle(t0 + ADMIN_IDLE_TIMEOUT_MS + 60 * 60 * 1000), false);
  } finally {
    (globalThis as Record<string, unknown>).window = origWindow;
  }
});
