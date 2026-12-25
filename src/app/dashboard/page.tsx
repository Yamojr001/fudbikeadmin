'use client';

import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';
import { Refresh, ShieldAlert, UserBadgeCheck, Wallet } from 'iconoir-react';
import { AdminShell, FudBikeMark } from '@/components/AdminShell';
import { useRealtime, useRealtimeStatus } from '@/components/RealtimeProvider';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira } from '@/lib/format';

interface OverviewResponse {
  privacyNotice: string;
  kpis: {
    ridesToday: number;
    ridesYesterday: number;
    activeBikersCount: number;
    activeUsersCount?: number;
    anonymousUsersCount?: number;
    verifiedBikersTotal: number;
    appFeeTodayKobo: number;
    openIncidentsCount: number;
  };
  ridesPerHour: Array<{ hour: number; count: number }>;
  ridesByFaculty: Array<{ faculty: string; count: number }>;
  verificationQueue: Array<{
    id: string;
    fullName: string;
    plateNumber: string;
    status: string;
    verificationStatus: string;
  }>;
}

export default function OverviewDashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const realtimeConnected = useRealtimeStatus();

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<OverviewResponse>('/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load operations overview');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useRealtime(['overview', 'bikers', 'trips', 'incidents', 'live-map'], () => {
    void load(true);
  });

  async function quickVerifyBiker(bikerId: string, fullName: string) {
    const badge = window.prompt(
      `Assign FUD Security Clearance Badge # for ${fullName}:`,
      `FUD-SEC-${Math.floor(100 + Math.random() * 900)}`,
    );
    if (!badge || badge.trim().length < 3) return;
    try {
      await apiFetch(`/admin/bikers/${bikerId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ securityBadgeNo: badge.trim() }),
      });
      setActionMsg(`Verified ${fullName} with badge ${badge.trim()}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    }
  }

  async function quickSuspendBiker(bikerId: string, fullName: string) {
    const reason = window.prompt(
      `Enter Security suspension reason for ${fullName} (min 5 chars):`,
    );
    if (!reason || reason.trim().length < 5) return;
    try {
      await apiFetch(`/admin/users/${bikerId}/suspend`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      });
      setActionMsg(`Suspended ${fullName} and disconnected active dispatch sessions.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suspension failed');
    }
  }

  const maxHourly = Math.max(1, ...(data?.ridesPerHour.map((p) => p.count) ?? [1]));
  const maxFaculty = Math.max(1, ...(data?.ridesByFaculty.map((f) => f.count) ?? [1]));

  const chartPoints = (data?.ridesPerHour ?? [])
    .map((pt, idx, arr) => {
      const x = arr.length <= 1 ? 20 : 20 + (idx / (arr.length - 1)) * 520;
      const y = 148 - (pt.count / maxHourly) * 118;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = chartPoints ? `20,150 ${chartPoints} 540,150` : '';

  return (
    <AdminShell
      title="Campus Operations Overview"
      subtitle="Federal University Dutse • Trip privacy restricted to aggregated metrics"
      actions={
        <>
          <span className="inline-flex items-center gap-2 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-bold text-on-surface">
            <span
              className={`w-2 h-2 rounded-full ${realtimeConnected ? 'bg-success' : 'bg-warning'}`}
            />
            {realtimeConnected ? 'Realtime Live' : 'Reconnecting'}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-bold text-on-surface hover:bg-surface-variant"
          >
            <Refresh width={15} height={15} />
            Refresh
          </button>
        </>
      }
    >
      {actionMsg && (
        <div className="px-4 py-3 rounded-md bg-success-container text-on-success-container text-xs font-bold border border-success/40">
          {actionMsg}
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-md bg-danger-container text-on-danger-container text-xs font-medium border border-danger">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 bg-surface border border-outline-variant rounded-md animate-pulse"
            />
          ))}
        </div>
      ) : data ? (
        <>
          {/* 5 Operational KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <article className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-bold">Rides Today</span>
                <span className="text-primary">
                  <FudBikeMark />
                </span>
              </div>
              <div>
                <p className="font-metric text-3xl font-bold text-on-surface tabular-nums">
                  {data.kpis.ridesToday.toLocaleString('en-NG')}
                </p>
                <p className="text-xs font-medium text-primary mt-1 tabular-nums">
                  {data.kpis.ridesYesterday.toLocaleString('en-NG')} completed yesterday
                </p>
              </div>
            </article>

            <article className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-bold">Active Users</span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
              </div>
              <div>
                <p className="font-metric text-3xl font-bold text-[#2563EB] tabular-nums">
                  {data.kpis.activeUsersCount ?? data.kpis.anonymousUsersCount ?? 0}
                </p>
                <Link
                  href="/live-map"
                  className="text-xs font-semibold text-primary hover:underline mt-1 inline-block tabular-nums"
                >
                  {data.kpis.anonymousUsersCount ?? 0} live dots (no PII) →
                </Link>
              </div>
            </article>

            <article className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-bold">Active Bikers</span>
                <UserBadgeCheck width={20} height={20} className="text-success" />
              </div>
              <div>
                <p className="font-metric text-3xl font-bold text-on-surface tabular-nums">
                  {data.kpis.activeBikersCount}
                </p>
                <p className="text-xs font-medium text-on-surface-variant mt-1 tabular-nums">
                  {data.kpis.verifiedBikersTotal} verified total
                </p>
              </div>
            </article>

            <article className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-bold">App Fee Today</span>
                <Wallet width={20} height={20} className="text-accent" />
              </div>
              <div>
                <p className="font-metric text-3xl font-bold text-on-surface tabular-nums">
                  {formatKoboToNaira(data.kpis.appFeeTodayKobo)}
                </p>
                <p className="text-xs font-medium text-on-surface-variant mt-1">
                  ₦10 per completed ride (biker-charged)
                </p>
              </div>
            </article>

            <article
              className={`bg-surface rounded-md p-4 flex flex-col justify-between gap-2 border ${
                data.kpis.openIncidentsCount > 0 ? 'border-danger' : 'border-outline-variant'
              }`}
            >
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="text-xs font-bold">Open Incidents</span>
                <ShieldAlert
                  width={20}
                  height={20}
                  className={
                    data.kpis.openIncidentsCount > 0 ? 'text-danger' : 'text-on-surface-variant'
                  }
                />
              </div>
              <div>
                <p
                  className={`font-metric text-3xl font-bold tabular-nums ${
                    data.kpis.openIncidentsCount > 0 ? 'text-danger' : 'text-on-surface'
                  }`}
                >
                  {data.kpis.openIncidentsCount}
                </p>
                <Link
                  href="/incidents"
                  className="text-xs font-semibold text-primary hover:underline mt-1 inline-block"
                >
                  Open Security review →
                </Link>
              </div>
            </article>
          </section>

          {/* Charts Row: Rides per Hour & Rides by Faculty */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-on-surface">Rides per Hour (Today)</h2>
                <span className="text-xs font-semibold text-on-surface-variant">7 AM – 7 PM</span>
              </div>
              <svg viewBox="0 0 560 175" className="w-full h-44" aria-label="Rides per hour chart">
                <line x1="20" y1="150" x2="540" y2="150" stroke="#DBE5DA" strokeWidth="1" />
                <line
                  x1="20"
                  y1="100"
                  x2="540"
                  y2="100"
                  stroke="#DBE5DA"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <line
                  x1="20"
                  y1="50"
                  x2="540"
                  y2="50"
                  stroke="#DBE5DA"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                {areaPoints && (
                  <polygon points={areaPoints} fill="#C2FFD2" fillOpacity="0.45" />
                )}
                {chartPoints && (
                  <polyline
                    points={chartPoints}
                    fill="none"
                    stroke="#0F6B3E"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <text x="16" y="168" fill="#3A4A43" fontSize="11">
                  7AM
                </text>
                <text x="180" y="168" fill="#3A4A43" fontSize="11">
                  11AM
                </text>
                <text x="270" y="168" fill="#10201A" fontSize="11" fontWeight="700">
                  1PM
                </text>
                <text x="395" y="168" fill="#3A4A43" fontSize="11">
                  4PM
                </text>
                <text x="515" y="168" fill="#3A4A43" fontSize="11">
                  7PM
                </text>
              </svg>
            </div>

            <div className="lg:col-span-5 bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-on-surface">Rides by Faculty</h2>
                <span className="text-xs font-semibold text-on-surface-variant">Today</span>
              </div>
              {data.ridesByFaculty.length === 0 ? (
                <p className="text-xs text-on-surface-variant py-8 text-center">
                  No completed rides recorded yet today.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data.ridesByFaculty.slice(0, 5).map((item, idx) => (
                    <div key={item.faculty}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-on-surface">{item.faculty}</span>
                        <span className="font-bold text-on-surface tabular-nums">{item.count}</span>
                      </div>
                      <div className="w-full h-2.5 bg-background rounded-sm overflow-hidden">
                        <div
                          className={`h-full ${idx === 2 ? 'bg-accent' : 'bg-primary'}`}
                          style={{ width: `${Math.max(8, (item.count / maxFaculty) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Biker Verification Queue Table */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-on-surface">Biker Verification Queue</h2>
              <Link
                href="/bikers"
                className="px-3 py-1.5 bg-surface border border-outline-variant rounded-md text-xs font-bold text-on-surface hover:bg-surface-variant"
              >
                View All Bikers
              </Link>
            </div>

            <div className="bg-surface border border-outline-variant rounded-md overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-variant border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-2.5 text-xs font-bold text-on-surface-variant">Biker</th>
                    <th className="px-4 py-2.5 text-xs font-bold text-on-surface-variant">
                      Plate Number
                    </th>
                    <th className="px-4 py-2.5 text-xs font-bold text-on-surface-variant">
                      Status
                    </th>
                    <th className="px-4 py-2.5 text-xs font-bold text-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {data.verificationQueue.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-xs text-on-surface-variant"
                      >
                        No registered bikers yet. New biker applications will appear here for FUD
                        Security review.
                      </td>
                    </tr>
                  ) : (
                    data.verificationQueue.map((biker) => (
                      <tr key={biker.id} className="hover:bg-background/60">
                        <td className="px-4 py-3 text-sm font-medium text-on-surface">
                          {biker.fullName}
                        </td>
                        <td className="px-4 py-3 text-sm text-on-surface-variant tabular-nums">
                          {biker.plateNumber}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill
                            status={
                              biker.status === 'SUSPENDED'
                                ? 'SUSPENDED'
                                : biker.verificationStatus
                            }
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {biker.status === 'SUSPENDED' ? (
                            <Link
                              href="/bikers"
                              className="px-2.5 py-1 bg-surface border border-outline-variant rounded-sm text-xs font-bold text-on-surface"
                            >
                              Review
                            </Link>
                          ) : biker.verificationStatus === 'VERIFIED' ? (
                            <button
                              type="button"
                              onClick={() => void quickSuspendBiker(biker.id, biker.fullName)}
                              className="px-2.5 py-1 bg-surface border border-outline-variant rounded-sm text-xs font-bold text-on-surface hover:bg-danger-container hover:text-on-danger-container"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void quickVerifyBiker(biker.id, biker.fullName)}
                              className="px-2.5 py-1 bg-primary text-on-primary rounded-sm text-xs font-bold hover:bg-primary-dark"
                            >
                              Verify Biker
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </AdminShell>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles =
    status === 'VERIFIED'
      ? 'bg-success-container text-on-success-container'
      : status === 'SUSPENDED' || status === 'REJECTED'
        ? 'bg-danger-container text-on-danger-container'
        : 'bg-warning-container text-on-warning-container';

  return (
    <span className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-bold ${styles}`}>
      {status}
    </span>
  );
}
