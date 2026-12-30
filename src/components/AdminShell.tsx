'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
  Bank,
  ClipboardCheck,
  DashboardSpeed,
  Group,
  Lock,
  LogOut,
  Map,
  MapPinPlus,
  PathArrow,
  QrCode,
  ShieldAlert,
  StatsReport,
  UserBadgeCheck,
  Xmark,
} from 'iconoir-react';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from './AdminAuthProvider';
import { BikeLoader } from './BikeLoader';
import { useRealtime } from './RealtimeProvider';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: DashboardSpeed },
  { href: '/live-map', label: 'Live Map', icon: Map },
  { href: '/places', label: 'Campus Places & Zones', icon: MapPinPlus },
  { href: '/bikers', label: 'Bikers', icon: UserBadgeCheck },
  { href: '/gate-qr', label: 'Gate QR & Access', icon: QrCode },
  { href: '/users', label: 'Users', icon: Group },
  { href: '/trips', label: 'Trips', icon: PathArrow },
  { href: '/analytics', label: 'Usage Analytics', icon: StatsReport },
  { href: '/finance', label: 'Finance & Split', icon: Bank },
  { href: '/incidents', label: 'Incidents', icon: ShieldAlert, hasBadge: true },
  { href: '/audit-log', label: 'Audit Log', icon: ClipboardCheck },
];

export function FudBikeMark() {
  return (
    <img
      src="/images/fud-logo.png"
      alt="FUD BIKE logo"
      className="w-full h-full object-cover rounded-[inherit]"
    />
  );
}

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout, setPin } = useAdminAuth();
  const [openIncidentsCount, setOpenIncidentsCount] = useState<number>(0);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);

  function openPinModal() {
    setNewPin('');
    setConfirmPin('');
    setPinError(null);
    setPinSuccess(null);
    setPinModalOpen(true);
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    setPinError(null);
    setPinSuccess(null);
    const cleaned = newPin.trim();
    if (!/^\d{4,6}$/.test(cleaned)) {
      setPinError('PIN must be 4 to 6 numeric digits.');
      return;
    }
    if (cleaned !== confirmPin.trim()) {
      setPinError('PIN and confirmation do not match.');
      return;
    }
    setSavingPin(true);
    try {
      await setPin(cleaned);
      setNewPin('');
      setConfirmPin('');
      setPinSuccess('Login PIN saved. You can now sign in with your email and PIN on any phone or browser.');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Could not save Login PIN.');
    } finally {
      setSavingPin(false);
    }
  }

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  const refreshIncidentBadge = React.useCallback(() => {
    if (!user) return;
    apiFetch<{ kpis: { openIncidentsCount: number } }>('/admin/overview')
      .then((data) => setOpenIncidentsCount(data.kpis.openIncidentsCount))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    refreshIncidentBadge();
  }, [refreshIncidentBadge, pathname]);

  useRealtime(['incidents', 'overview'], refreshIncidentBadge);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="bg-surface border border-outline-variant rounded-md px-8 py-5">
          <BikeLoader label="Verifying FUD Security session..." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-background print:h-auto print:overflow-visible print:bg-white print:block">
      {/* Persistent 240px Dark Forest-Green Sidebar (scrolls independently) */}
      <aside className="w-full lg:w-60 shrink-0 lg:h-screen lg:overflow-hidden bg-primary-dark text-on-primary-dark flex flex-col p-4 print:hidden">
        <Link href="/dashboard" className="shrink-0 flex items-center gap-2.5 px-2 py-1 mb-5 focus:outline-none">
          <div className="w-8 h-8 rounded-sm overflow-hidden bg-[#083A18] flex items-center justify-center shrink-0">
            <FudBikeMark />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight">FUD BIKE</span>
            <span className="block text-xs font-medium text-primary-container">
              Admin Console
            </span>
          </div>
        </Link>

        <nav
          aria-label="Admin navigation"
          className="flex-1 min-h-0 lg:overflow-y-auto flex flex-col gap-1 pr-0.5"
        >
            {NAV_ITEMS.map(({ href, label, icon: Icon, hasBadge }) => {
              const isActive =
                href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-100 ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-on-primary-dark/90 hover:bg-primary/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon width={18} height={18} strokeWidth={1.9} aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </span>
                  {hasBadge && openIncidentsCount > 0 && (
                    <span className="px-1.5 py-0.5 bg-danger text-on-danger rounded-sm text-xs font-bold tabular-nums">
                      {openIncidentsCount}
                    </span>
                  )}
                </Link>
              );
            })}
        </nav>

        <div className="shrink-0 border-t border-primary pt-4 mt-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-on-primary-dark truncate">
              {user.fullName ?? user.email}
            </p>
            <p className="text-xs text-primary-container truncate">
              {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Security Division'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={openPinModal}
              title="Set or change Login PIN"
              aria-label="Set or change Login PIN"
              className="p-2 rounded-md text-primary-container hover:bg-primary hover:text-on-primary transition-colors"
            >
              <Lock width={16} height={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              title="Log out"
              aria-label="Log out"
              className="p-2 rounded-md text-primary-container hover:bg-primary hover:text-on-primary transition-colors"
            >
              <LogOut width={16} height={16} strokeWidth={2} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace (scrolls independently) */}
      <main className="flex-1 min-w-0 lg:h-screen lg:overflow-y-auto p-6 lg:p-8 print:h-auto print:overflow-visible print:p-0">
        <div className="flex flex-col gap-6 print:gap-0">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-4 print:hidden">
            <div>
              <h1 className="font-headline text-2xl font-bold text-on-background tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-on-surface-variant mt-1">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </header>

          {children}
        </div>
      </main>

      {pinModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-pin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden"
        >
          <div className="w-full max-w-sm bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-4 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="admin-pin-modal-title"
                  className="font-headline text-base font-bold text-on-surface"
                >
                  Set / Change Login PIN
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Use a 4 to 6-digit PIN for fast sign-in on mobile or desktop for{' '}
                  <span className="font-medium text-on-surface">{user.email}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                aria-label="Close PIN modal"
                className="p-1.5 rounded-md text-on-surface-variant hover:bg-background hover:text-on-surface"
              >
                <Xmark width={16} height={16} strokeWidth={2} />
              </button>
            </div>

            {pinError && (
              <div className="p-3 rounded-md bg-danger-container border border-danger text-xs font-medium text-on-danger-container">
                {pinError}
              </div>
            )}

            {pinSuccess && (
              <div className="p-3 rounded-md bg-success-container border border-primary/30 text-xs font-medium text-on-success-container">
                {pinSuccess}
              </div>
            )}

            <form onSubmit={handleSavePin} className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">New PIN (4–6 digits)</span>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{4,6}"
                  maxLength={6}
                  required
                  autoComplete="new-password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="w-full h-11 px-3 bg-background border border-outline-variant rounded-md text-base font-bold tracking-[0.35em] tabular-nums text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Confirm PIN</span>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{4,6}"
                  maxLength={6}
                  required
                  autoComplete="new-password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="w-full h-11 px-3 bg-background border border-outline-variant rounded-md text-base font-bold tracking-[0.35em] tabular-nums text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="h-10 px-4 rounded-md border border-outline-variant text-xs font-semibold text-on-surface hover:bg-background"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingPin}
                  className="h-10 px-4 rounded-md bg-primary text-on-primary text-xs font-semibold hover:brightness-95 disabled:opacity-50"
                >
                  {savingPin ? 'Saving...' : 'Save Login PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
