'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminUser,
  apiFetch,
  clearAdminTokens,
  getStoredAccessToken,
  saveAdminTokens,
} from '@/lib/api';

interface AdminAuthContextValue {
  user: AdminUser | null;
  isLoading: boolean;
  requestOtp: (email: string) => Promise<{ resendAfterSeconds: number }>;
  verifyOtp: (email: string, code: string) => Promise<AdminUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

const DEVICE_ID = 'fud-admin-web-console';

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ user: AdminUser }>('/auth/me');
      if (res.user.role !== 'SUPER_ADMIN' && res.user.role !== 'SECURITY') {
        clearAdminTokens();
        setUser(null);
      } else {
        setUser(res.user);
      }
    } catch {
      clearAdminTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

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
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    clearAdminTokens();
    setUser(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{ user, isLoading, requestOtp, verifyOtp, logout, refreshUser }}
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
