'use client';

import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { FudBikeMark } from '@/components/AdminShell';

export default function AdminLoginPage() {
  const router = useRouter();
  const { requestOtp, verifyOtp } = useAdminAuth();
  const [email, setEmail] = useState('superadmin@fudbike.edu.ng');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!otpSent) {
        await requestOtp(email);
        setOtpSent(true);
      } else {
        await verifyOtp(email, code);
        router.replace('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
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
            Sign in with Email OTP
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Use your authorized FUD Super Admin or Security Division email address.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-danger-container border border-danger text-xs font-medium text-on-danger-container">
            {error}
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
              disabled={otpSent}
              placeholder="superadmin@fudbike.edu.ng"
              className="w-full h-11 px-3 bg-background border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          {otpSent && (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-primary">
                6-Digit OTP sent to {email} (check API logs in local dev)
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full h-11 px-3 bg-background border border-primary rounded-md text-base font-bold tracking-widest tabular-nums text-on-surface focus:outline-none"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-accent text-on-accent font-bold text-sm rounded-md hover:brightness-95 disabled:opacity-50 transition-all"
          >
            {submitting
              ? 'Please wait...'
              : otpSent
                ? 'Verify OTP & Enter Console'
                : 'Send Verification Code'}
          </button>

          {otpSent && (
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setCode('');
                setError(null);
              }}
              className="text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            >
              Use a different email
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
