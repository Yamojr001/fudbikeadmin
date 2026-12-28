'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { FudBikeMark } from '@/components/AdminShell';

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const { requestOtp, verifyOtp, loginWithPin, sessionExpiredReason } = useAdminAuth();
  const [authMode, setAuthMode] = useState<'pin' | 'otp'>('pin');
  const [email, setEmail] = useState('superadmin@fudbike.edu.ng');
  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!otpSent || resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, resendSeconds]);

  function switchMode(nextMode: 'pin' | 'otp') {
    setAuthMode(nextMode);
    setError(null);
    setInfo(null);
    if (nextMode === 'pin') {
      setOtpSent(false);
      setResendSeconds(0);
      setCode('');
    } else {
      setPin('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setInfo(null);
    try {
      if (authMode === 'pin') {
        const cleanedPin = pin.trim();
        if (!/^\d{4,6}$/.test(cleanedPin)) {
          setError('Enter your 4 to 6-digit numeric Login PIN.');
          return;
        }
        await loginWithPin(email, cleanedPin);
        router.replace('/dashboard');
        return;
      }

      if (!otpSent) {
        const res = await requestOtp(email);
        setOtpSent(true);
        setResendSeconds(res.resendAfterSeconds || 60);
      } else {
        await verifyOtp(email, code);
        router.replace('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (resendSeconds > 0 || resending || submitting) return;
    setResending(true);
    setError(null);
    setInfo(null);
    try {
      const res = await requestOtp(email);
      setCode('');
      setResendSeconds(res.resendAfterSeconds || 60);
      setInfo(`A new 6-digit verification code was sent to ${email.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend OTP');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface border border-outline-variant rounded-md p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-sm bg-primary text-on-primary flex items-center justify-center">
              <FudBikeMark />
            </div>
            <div>
              <span className="block text-sm font-bold text-on-surface">FUD BIKE</span>
              <span className="block text-xs text-on-surface-variant">
                Management &amp; Security Console
              </span>
            </div>
          </div>
          <span className="px-2 py-1 rounded-sm bg-primary-container text-on-primary-container text-xs font-bold">
            Staff Only
          </span>
        </div>

        <div>
          <h1 className="font-headline text-xl font-bold text-on-background">
            {authMode === 'pin' ? 'Sign in with Login PIN' : 'Sign in with Email OTP'}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Use your authorized FUD Super Admin or Security Division email address.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sign-in method"
          className="grid grid-cols-2 gap-1 p-1 rounded-md bg-background border border-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authMode === 'pin'}
            onClick={() => switchMode('pin')}
            className={`h-9 rounded text-xs font-semibold transition-colors ${
              authMode === 'pin'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Login PIN
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMode === 'otp'}
            onClick={() => switchMode('otp')}
            className={`h-9 rounded text-xs font-semibold transition-colors ${
              authMode === 'otp'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Email OTP
          </button>
        </div>

        {sessionExpiredReason === 'idle' && !error && !info && (
          <div className="p-3 rounded-md bg-warning-container border border-warning text-xs font-medium text-on-warning-container">
            You were signed out after 2 hours of inactivity. Sign in again to continue.
          </div>
        )}

        {error && (
          <div className="p-3 rounded-md bg-danger-container border border-danger text-xs font-medium text-on-danger-container">
            {error}
          </div>
        )}

        {info && (
          <div className="p-3 rounded-md bg-success-container border border-primary/30 text-xs font-medium text-on-success-container">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-on-surface">Staff Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={authMode === 'otp' && otpSent}
              placeholder="superadmin@fudbike.edu.ng"
              className="w-full h-11 px-3 bg-background border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          {authMode === 'pin' && (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-on-surface">Login PIN (4–6 digits)</span>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4,6}"
                maxLength={6}
                required
                autoComplete="current-password"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full h-11 px-3 bg-background border border-outline-variant rounded-md text-base font-bold tracking-[0.35em] tabular-nums text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          )}

          {authMode === 'otp' && otpSent && (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-primary">
                6-Digit OTP sent to {email}
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full h-11 px-3 bg-background border border-primary rounded-md text-base font-bold tracking-widest tabular-nums text-on-surface focus:outline-none"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={submitting || resending}
            className="w-full h-11 bg-accent text-on-accent font-bold text-sm rounded-md hover:brightness-95 disabled:opacity-50 transition-all"
          >
            {submitting
              ? 'Please wait...'
              : authMode === 'pin'
                ? 'Sign In with PIN'
                : otpSent
                  ? 'Verify OTP & Enter Console'
                  : 'Send Verification Code'}
          </button>

          {authMode === 'pin' && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-on-surface-variant">
                First time or forgot PIN?
              </span>
              <button
                type="button"
                onClick={() => switchMode('otp')}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Sign in with Email OTP
              </button>
            </div>
          )}

          {authMode === 'otp' && otpSent && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={resendSeconds > 0 || resending || submitting}
                onClick={() => void handleResendOtp()}
                className={`text-xs font-semibold tabular-nums transition-colors ${
                  resendSeconds > 0 || resending
                    ? 'text-muted cursor-not-allowed'
                    : 'text-primary hover:underline'
                }`}
              >
                {resending
                  ? 'Resending OTP...'
                  : resendSeconds > 0
                    ? `Resend OTP in ${formatCountdown(resendSeconds)}`
                    : 'Resend OTP'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setResendSeconds(0);
                  setCode('');
                  setError(null);
                  setInfo(null);
                }}
                className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
              >
                Use a different email
              </button>
            </div>
          )}
        </form>

        <div className="border-t border-outline-variant pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-on-surface-variant hover:text-primary"
          >
            ← Back to FUD Bike public website
          </Link>
        </div>
      </div>
    </div>
  );
}
