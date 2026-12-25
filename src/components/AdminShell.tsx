'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import {
  Bank,
  ClipboardCheck,
  DashboardSpeed,
  LogOut,
  Map,
  MapPinPlus,
  PathArrow,
  ShieldAlert,
  UserBadgeCheck,
} from 'iconoir-react';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from './AdminAuthProvider';
import { BikeLoader } from './BikeLoader';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: DashboardSpeed },
  { href: '/live-map', label: 'Live Map', icon: Map },
  { href: '/places', label: 'Campus Places & Zones', icon: MapPinPlus },
  { href: '/bikers', label: 'Bikers', icon: UserBadgeCheck },
  { href: '/trips', label: 'Trips', icon: PathArrow },
  { href: '/finance', label: 'Finance & Split', icon: Bank },
  { href: '/incidents', label: 'Incidents', icon: ShieldAlert, hasBadge: true },
  { href: '/audit-log', label: 'Audit Log', icon: ClipboardCheck },
];

export function FudBikeMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="6.5" cy="16.5" r="3" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="17.5" cy="16.5" r="3" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M6.5 16.5L10.5 11H15L17.5 16.5M10.5 11L9 7.5H6.5M14 7.5H16.5L17.5 10"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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
  const { user, isLoading, logout } = useAdminAuth();
  const [openIncidentsCount, setOpenIncidentsCount] = useState<number>(0);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    apiFetch<{ kpis: { openIncidentsCount: number } }>('/admin/overview')
      .then((data) => {
        if (active) setOpenIncidentsCount(data.kpis.openIncidentsCount);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, pathname]);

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
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Persistent 240px Dark Forest-Green Sidebar */}
      <aside className="w-full lg:w-60 shrink-0 lg:min-h-screen bg-primary-dark text-on-primary-dark flex flex-col justify-between p-4">
        <div className="flex flex-col gap-6">
          <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-1 focus:outline-none">
            <div className="w-8 h-8 rounded-sm bg-accent text-on-accent flex items-center justify-center shrink-0">
              <FudBikeMark />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight">FUD BIKE</span>
              <span className="block text-xs font-medium text-primary-container">
                Admin Console
              </span>
            </div>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1">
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
        </div>

        <div className="border-t border-primary pt-4 mt-6 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-on-primary-dark truncate">
              {user.fullName ?? user.email}
            </p>
            <p className="text-xs text-primary-container truncate">
              {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Security Division'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout().then(() => router.replace('/login'))}
            aria-label="Log out"
            className="p-2 rounded-md text-primary-container hover:bg-primary hover:text-on-primary transition-colors"
          >
            <LogOut width={16} height={16} strokeWidth={2} />
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-6 lg:p-8 flex flex-col gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-4">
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
      </main>
    </div>
  );
}
