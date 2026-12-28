'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AdminUser,
  apiFetch,
  clearAdminTokens,
  getStoredAccessToken,
  isAdminSessionIdle,
  saveAdminTokens,
  touchAdminActivity,
} from '@/lib/api';

interface AdminAuthContextValue {
  user: AdminUser | null;
  isLoading: boolean;
  sessionExpiredReason: 'idle' | null;
  checkAccount: (email: string) => Promise<{ exists: boolean; hasPin: boolean }>;
  requestOtp: (email: string) => Promise<{ resendAfterSeconds: number }>;
  verifyOtp: (email: string, code: string) => Promise<AdminUser>;
  loginWithPin: (email: string, pin: string) => Promise<AdminUser>;
  setPin: (pin: string, currentPin?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

const DEVICE_ID = 'fud-admin-web-console';
const ACTIVITY_WRITE_THROTTLE_MS = 15_000;
const IDLE_CHECK_INTERVAL_MS = 30_000;
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'wheel', 'touchstart', 'pointerdown'] as const;

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpiredReason, setSessionExpiredReason] = useState<'idle' | null>(null);
  const lastWriteRef = useRef(0);

  const expireForInactivity = useCallback(() => {
    clearAdminTokens();
    setUser(null);
    setSessionExpiredReason('idle');
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    // A reload keeps the session unless the console was left untouched for 2+ hours.
    if (isAdminSessionIdle()) {
      expireForInactivity();
      setIsLoading(false);
      return;
    }

    try {
      const res = await apiFetch<{ user: AdminUser }>('/auth/me');
      if (res.user.role !== 'SUPER_ADMIN' && res.user.role !== 'SECURITY') {
        clearAdminTokens();
        setUser(null);
      } else {
        touchAdminActivity();
        setUser(res.user);
      }
    } catch {
      clearAdminTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [expireForInactivity]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Track real user input (not background polling) and sign out after 2 hours of inactivity.
  useEffect(() => {
    if (!user) return;

    const markActive = () => {
      const now = Date.now();
      if (now - lastWriteRef.current < ACTIVITY_WRITE_THROTTLE_MS) return;
      lastWriteRef.current = now;
      touchAdminActivity(now);
    };

    const checkIdle = () => {
      if (isAdminSessionIdle()) expireForInactivity();
    };

    // Another tab signing out (or timing out) must sign this tab out too.
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'fud_admin_access_token' && !event.newValue) {
        setUser(null);
      }
    };

    markActive();
    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, markActive, { passive: true });
    }
    window.addEventListener('storage', onStorage);
    const timer = window.setInterval(checkIdle, IDLE_CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', checkIdle);

    return () => {
      for (const name of ACTIVITY_EVENTS) {
        window.removeEventListener(name, markActive);
      }
      window.removeEventListener('storage', onStorage);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', checkIdle);
    };
  }, [user, expireForInactivity]);

  const checkAccount = useCallback(async (email: string) => {
    return apiFetch<{ exists: boolean; hasPin: boolean }>('/auth/account/check', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() }),
    });
  }, []);

  const requestOtp = useCallback(async (email: string) => {
    const res = await apiFetch<{ resendAfterSeconds?: number }>('/auth/email/otp/request', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), deviceId: DEVICE_ID }),
    });
    return { resendAfterSeconds: res.resendAfterSeconds ?? 60 };
  }, []);

  const verifyOtp = useCallback(async (email: string, code: string) => {
    const res = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: AdminUser;
    }>('/auth/email/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim(),
        code: code.trim(),
        deviceId: DEVICE_ID,
      }),
    });

    if (res.user.role !== 'SUPER_ADMIN' && res.user.role !== 'SECURITY') {
      throw new Error('This account does not have FUD Security or Super Admin privileges.');
    }

    saveAdminTokens(res.accessToken, res.refreshToken);
    touchAdminActivity();
    setSessionExpiredReason(null);
    setUser(res.user);
    return res.user;
  }, []);

  const loginWithPin = useCallback(async (email: string, pin: string) => {
    const res = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: AdminUser;
    }>('/auth/pin/login', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim(),
        pin: pin.trim(),
        deviceId: DEVICE_ID,
      }),
    });

    if (res.user.role !== 'SUPER_ADMIN' && res.user.role !== 'SECURITY') {
      throw new Error('This account does not have FUD Security or Super Admin privileges.');
    }

    saveAdminTokens(res.accessToken, res.refreshToken);
    touchAdminActivity();
    setSessionExpiredReason(null);
    setUser(res.user);
    return res.user;
  }, []);

  const setPin = useCallback(async (pin: string, currentPin?: string) => {
    await apiFetch<{ hasPin: true }>('/auth/pin/set', {
      method: 'POST',
      body: JSON.stringify({
        pin: pin.trim(),
        ...(currentPin?.trim() ? { currentPin: currentPin.trim() } : {}),
      }),
    });
  }, []);

  const logout = useCallback(async () => {
    clearAdminTokens();
    setUser(null);
    setSessionExpiredReason(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        isLoading,
        sessionExpiredReason,
        checkAccount,
        requestOtp,
        verifyOtp,
        loginWithPin,
        setPin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
