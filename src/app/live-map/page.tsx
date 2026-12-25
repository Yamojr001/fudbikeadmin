'use client';

import dynamic from 'next/dynamic';
import React, { useCallback, useEffect, useState } from 'react';
import { Refresh } from 'iconoir-react';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import type {
  AnonymousUserDot,
  DemandZonePoint,
  OnlineBikerLive,
} from '@/components/LiveOperationsMap';
import { apiFetch } from '@/lib/api';
import { formatTimestamp } from '@/lib/format';

const LiveOperationsMap = dynamic(() => import('@/components/LiveOperationsMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[480px] rounded-md border border-outline-variant bg-surface-variant flex items-center justify-center text-sm text-on-surface-variant">
      Loading FUD live campus operations map...
    </div>
  ),
});

interface LiveMapResponse {
  onlineBikersCount: number;
  onlineBikers: OnlineBikerLive[];
  activeUsersCount?: number;
  anonymousUsersCount?: number;
  anonymousUsers?: AnonymousUserDot[];
  demandHeatmap: DemandZonePoint[];
}

export default function LiveMapPage() {
  const [snapshot, setSnapshot] = useState<LiveMapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showAnonymousUsers, setShowAnonymousUsers] = useState(true);
  const [selectedBikerId, setSelectedBikerId] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);

  const loadSnapshot = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<LiveMapResponse>('/admin/live-map');
      setSnapshot(data);
      setLastRefreshedAt(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch live campus map');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot(false);
  }, [loadSnapshot]);

  useRealtime(['live-map', 'places', 'trips', 'bikers'], () => {
    void loadSnapshot(true);
  });

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadSnapshot(true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadSnapshot]);

  const bikers = snapshot?.onlineBikers ?? [];
  const anonymousUsers = snapshot?.anonymousUsers ?? [];
  const activeUsersCount = Math.max(snapshot?.activeUsersCount ?? 0, anonymousUsers.length);
  const demandHeatmap = snapshot?.demandHeatmap ?? [];
  const onTripCount = bikers.filter((b) => b.onTrip).length;
  const availableCount = bikers.length - onTripCount;
  const busyOrHighZones = demandHeatmap.filter(
    (z) => z.demandLevel === 'HIGH' || z.demandLevel === 'BUSY',
  ).length;

  return (
    <AdminShell
      title="Live Campus Operations Map"
      subtitle="Real-time verified biker telemetry, anonymous user dots (zero PII), and hourly zone demand heatmap"
      actions={
        <>
          <label className="inline-flex items-center gap-2 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-medium text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showAnonymousUsers}
              onChange={(e) => setShowAnonymousUsers(e.target.checked)}
              className="w-3.5 h-3.5 accent-primary"
            />
            User dots (anonymous)
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-medium text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="w-3.5 h-3.5 accent-primary"
            />
            Auto-refresh (5s)
          </label>
          <button
            type="button"
            onClick={() => void loadSnapshot(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
          >
            <Refresh width={14} height={14} strokeWidth={2} />
            Refresh
          </button>
        </>
      }
    >
      {error && (
        <div className="bg-danger-container text-on-danger-container border border-danger/30 rounded-md px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Operational summary bar */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Online Bikers</p>
          <p className="font-metric text-2xl font-bold text-on-surface tabular-nums mt-1">
            {loading ? '—' : bikers.length}
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Available for Dispatch</p>
          <p className="font-metric text-2xl font-bold text-primary tabular-nums mt-1">
            {loading ? '—' : availableCount}
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">On Active Trip</p>
          <p className="font-metric text-2xl font-bold text-on-accent-container tabular-nums mt-1">
            {loading ? '—' : onTripCount}
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Active Users</p>
          <p className="font-metric text-2xl font-bold text-[#2563EB] tabular-nums mt-1">
            {loading ? '—' : activeUsersCount}
          </p>
          <p className="text-xs text-muted mt-1 tabular-nums">
            {anonymousUsers.length} anonymous dot{anonymousUsers.length === 1 ? '' : 's'} · No PII
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Elevated Demand Zones</p>
          <p className="font-metric text-2xl font-bold text-on-surface tabular-nums mt-1">
            {loading ? '—' : busyOrHighZones}
          </p>
          {lastRefreshedAt && (
            <p className="text-xs text-muted mt-1">Updated {formatTimestamp(lastRefreshedAt)}</p>
          )}
        </div>
      </section>

      {/* Interactive Live Operations Map */}
      <LiveOperationsMap
        bikers={bikers}
        anonymousUsers={anonymousUsers}
        showAnonymousUsers={showAnonymousUsers}
        demandHeatmap={demandHeatmap}
        selectedBikerId={selectedBikerId}
        onSelectBiker={(b) => setSelectedBikerId(b.bikerId)}
      />

      {/* Online Bikers Telemetry + Zone Demand Split */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-surface border border-outline-variant rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Online Biker Telemetry ({bikers.length})
            </h2>
            <span className="text-xs text-on-surface-variant">
              Filtered to GPS precision &le; 50m
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                  <th className="px-4 py-2.5">Biker &amp; Plate</th>
                  <th className="px-4 py-2.5">Dispatch State</th>
                  <th className="px-4 py-2.5">Motion</th>
                  <th className="px-4 py-2.5 text-right">Speed</th>
                  <th className="px-4 py-2.5 text-right">Accuracy</th>
                  <th className="px-4 py-2.5 text-right">Last Ping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {bikers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                      No verified bikers are currently online. Verified bikers appear here as soon
                      as they go online with a Fee Wallet balance of at least ₦10.
                    </td>
                  </tr>
                ) : (
                  bikers.map((biker) => (
                    <tr
                      key={biker.bikerId}
                      onClick={() => setSelectedBikerId(biker.bikerId)}
                      className={`cursor-pointer hover:bg-background/60 ${
                        selectedBikerId === biker.bikerId ? 'bg-accent-container/40' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-on-surface">{biker.fullName}</p>
                        <p className="font-mono text-xs text-on-surface-variant">
                          {biker.plateNumber}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-semibold ${
                            biker.onTrip
                              ? 'bg-accent-container text-on-accent-container'
                              : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {biker.onTrip ? 'On Trip' : 'Available'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs font-medium text-on-surface-variant">
                        {biker.motionState}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-xs">
                        {(biker.speedMps * 3.6).toFixed(1)} km/h
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-xs text-on-surface-variant">
                        ±{biker.accuracyMeters.toFixed(1)}m
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-xs text-on-surface-variant">
                        {formatTimestamp(biker.lastSeenAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant">
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Hourly Zone Demand
            </h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {demandHeatmap.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-on-surface-variant">
                No active campus zones configured.
              </p>
            ) : (
              demandHeatmap.map((zone) => (
                <div key={zone.zoneId} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{zone.name}</p>
                    <p className="text-xs font-mono text-on-surface-variant">{zone.code}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold tabular-nums text-on-surface">
                      {zone.ridesLastHour}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-xs font-semibold ${
                        zone.demandLevel === 'HIGH'
                          ? 'bg-danger-container text-on-danger-container'
                          : zone.demandLevel === 'BUSY'
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-surface-variant text-on-surface-variant'
                      }`}
                    >
                      {zone.demandLevel}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
