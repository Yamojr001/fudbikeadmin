'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira as formatNairaFromKobo } from '@/lib/format';

interface UsageAnalyticsData {
  kpis: {
    totalTrips: number;
    completedTrips: number;
    cancelledTrips: number;
    completionRatePct: number;
    totalGrossVolumeKobo: number;
    totalAppFeesKobo: number;
    avgFareKobo: number;
    walletTrips: number;
    cashTrips: number;
    walletSharePct: number;
    cashSharePct: number;
    avgRiderRating: number;
    ratedTripsCount: number;
    gateScansToday: number;
    currentlyInsideCampus: number;
  };
  dailyTrend: Array<{
    date: string;
    trips: number;
    completed: number;
    grossKobo: number;
    gateScans: number;
  }>;
  hourlyPeak: Array<{ hour: number; trips: number }>;
  topZones: Array<{ zoneId: string; zoneName: string; trips: number }>;
  ratingDistribution: Array<{ stars: number; count: number }>;
}

export default function UsageAnalyticsPage() {
  const [data, setData] = useState<UsageAnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(() => {
    apiFetch<UsageAnalyticsData>('/admin/usage-analytics')
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load usage analytics'));
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useRealtime(['trips', 'gate-qr', 'overview', 'finance'], loadAnalytics);

  const kpis = data?.kpis;
  const maxDailyTrips = Math.max(1, ...(data?.dailyTrend.map((d) => d.trips) ?? [1]));
  const maxHourlyTrips = Math.max(1, ...(data?.hourlyPeak.map((h) => h.trips) ?? [1]));
  const totalRated = Math.max(
    1,
    (data?.ratingDistribution ?? []).reduce((sum, r) => sum + r.count, 0),
  );

  return (
    <AdminShell
      title="Usage Analytics"
      subtitle="Operational ridership trends, peak campus hours, payment mix, zone demand, and gate activity."
    >
      {error && (
        <div className="bg-danger-container border border-danger/30 text-on-danger-container rounded-md px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Key Operational Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Total / Completed Trips</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {kpis?.totalTrips ?? 0}{' '}
            <span className="text-sm font-medium text-primary">
              ({kpis?.completionRatePct ?? 0}% done)
            </span>
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Gross Ride Volume</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {formatNairaFromKobo(kpis?.totalGrossVolumeKobo ?? 0)}
          </div>
          <div className="text-xs text-on-surface-variant mt-0.5">
            Avg fare: {formatNairaFromKobo(kpis?.avgFareKobo ?? 0)}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Wallet vs Cash Split</div>
          <div className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {kpis?.walletSharePct ?? 0}% / {kpis?.cashSharePct ?? 0}%
          </div>
          <div className="text-xs text-on-surface-variant mt-0.5">
            {kpis?.walletTrips ?? 0} wallet · {kpis?.cashTrips ?? 0} cash
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Rider Quality & Gate Scans</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            ★ {kpis?.avgRiderRating.toFixed(2) ?? '5.00'}
          </div>
          <div className="text-xs text-on-surface-variant mt-0.5">
            {kpis?.gateScansToday ?? 0} gate scans today · {kpis?.currentlyInsideCampus ?? 0} bikes
            inside
          </div>
        </div>
      </div>

      {/* 14-Day Daily Ridership Bar Chart */}
      <section className="bg-surface border border-outline-variant rounded-md p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-on-background">
              14-Day Ridership & Gate Activity
            </h2>
            <p className="text-xs text-on-surface-variant">
              Daily total ride requests across FUD campus and off-campus zones
            </p>
          </div>
        </div>
        <div className="grid grid-cols-14 gap-1.5 items-end h-44 pt-4">
          {(data?.dailyTrend ?? []).map((day) => {
            const pct = Math.max(6, Math.round((day.trips / maxDailyTrips) * 100));
            return (
              <div key={day.date} className="flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-[10px] font-semibold text-on-surface-variant tabular-nums">
                  {day.trips > 0 ? day.trips : ''}
                </span>
                <div
                  title={`${day.date}: ${day.trips} trips (${day.completed} completed), ${day.gateScans} gate scans`}
                  className="w-full max-w-[26px] rounded-t bg-primary/85 hover:bg-primary transition-colors"
                  style={{ height: `${pct}%` }}
                />
                <span className="text-[10px] text-on-surface-variant tabular-nums">
                  {day.date.slice(8)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Peak Hours + Top Zones & Ratings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-outline-variant rounded-md p-5">
          <h2 className="text-base font-semibold text-on-background">Peak Campus Hours (14d)</h2>
          <p className="text-xs text-on-surface-variant mb-4">
            Hourly ride demand distribution (00:00–23:00)
          </p>
          <div className="flex items-end gap-1 h-36">
            {(data?.hourlyPeak ?? []).map((h) => {
              const pct = Math.max(4, Math.round((h.trips / maxHourlyTrips) * 100));
              return (
                <div key={h.hour} className="flex-1 flex flex-col items-center h-full justify-end">
                  <div
                    title={`${String(h.hour).padStart(2, '0')}:00 — ${h.trips} trips`}
                    className="w-full rounded-t bg-accent/80 hover:bg-accent"
                    style={{ height: `${pct}%` }}
                  />
                  {h.hour % 4 === 0 && (
                    <span className="text-[10px] text-on-surface-variant mt-1 tabular-nums">
                      {h.hour}h
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-5">
          <div>
            <h2 className="text-base font-semibold text-on-background mb-2">
              Top Pickup Zones (14d)
            </h2>
            <div className="divide-y divide-outline-variant border border-outline-variant rounded-md">
              {(data?.topZones ?? []).length === 0 ? (
                <div className="p-3 text-xs text-on-surface-variant">No zone trips recorded yet.</div>
              ) : (
                (data?.topZones ?? []).map((z) => (
                  <div
                    key={z.zoneId}
                    className="px-3 py-2 flex items-center justify-between text-sm"
                  >
                    <span className="text-on-background font-medium">{z.zoneName}</span>
                    <span className="tabular-nums text-on-surface-variant font-semibold">
                      {z.trips} trips
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h2 className="text-base font-semibold text-on-background mb-2">
              Rider Rating Distribution
            </h2>
            <div className="flex flex-col gap-2">
              {(data?.ratingDistribution ?? []).map((row) => {
                const widthPct = Math.round((row.count / totalRated) * 100);
                return (
                  <div key={row.stars} className="flex items-center gap-3 text-xs">
                    <span className="w-10 font-semibold text-on-background">{row.stars} ★</span>
                    <div className="flex-1 h-2.5 bg-background rounded overflow-hidden border border-outline-variant">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="w-10 text-right tabular-nums text-on-surface-variant">
                      {row.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
