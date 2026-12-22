'use client';

import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Refresh } from 'iconoir-react';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira } from '@/lib/format';

interface TripsSummaryResponse {
  privacyNotice: string;
  byStatus: Array<{
    status: string;
    count: number;
    totalFareKobo: number;
  }>;
  byPaymentMethod: Array<{
    paymentMethod: 'WALLET' | 'CASH' | string;
    count: number;
    totalFareKobo: number;
    totalAppFeeKobo: number;
  }>;
  topRoutes: Array<{
    originZone: string;
    destinationZone: string;
    completedRides: number;
  }>;
}

export default function AggregatedTripsPage() {
  const [data, setData] = useState<TripsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<TripsSummaryResponse>('/admin/trips/summary');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load aggregated trips summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const totalTrips = (data?.byStatus ?? []).reduce((sum, row) => sum + row.count, 0);
  const completedRow = (data?.byStatus ?? []).find((r) => r.status === 'COMPLETED');
  const completedCount = completedRow?.count ?? 0;
  const completedGrossKobo = completedRow?.totalFareKobo ?? 0;
  const totalAppFeesKobo = (data?.byPaymentMethod ?? []).reduce(
    (sum, row) => sum + row.totalAppFeeKobo,
    0,
  );

  return (
    <AdminShell
      title="Aggregated Campus Trips"
      subtitle="High-level route volume, status counts, and Wallet vs. Cash split with strict student privacy"
      actions={
        <button
          type="button"
          onClick={() => void loadSummary()}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
        >
          <Refresh width={14} height={14} strokeWidth={2} />
          Refresh
        </button>
      }
    >
      {/* Section 9 Privacy Policy Banner */}
      <div className="bg-surface-variant border border-outline-variant rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock width={16} height={16} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs font-medium text-on-surface">
            {data?.privacyNotice ??
              'Aggregated route and payment summaries only; individual trips require an open incident.'}
          </p>
        </div>
        <Link
          href="/incidents"
          className="text-xs font-semibold text-primary hover:underline shrink-0"
        >
          Open Incidents (Audited Break-Glass) →
        </Link>
      </div>

      {error && (
        <div className="bg-danger-container text-on-danger-container border border-danger/30 rounded-md px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Summary KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">All Recorded Trips</p>
          <p className="font-metric text-2xl font-bold text-on-surface tabular-nums mt-1">
            {loading ? '—' : totalTrips.toLocaleString('en-NG')}
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Completed Trips</p>
          <p className="font-metric text-2xl font-bold text-primary tabular-nums mt-1">
            {loading ? '—' : completedCount.toLocaleString('en-NG')}
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Completed Fare Volume</p>
          <p className="font-metric text-2xl font-bold text-on-surface tabular-nums mt-1">
            {loading ? '—' : formatKoboToNaira(completedGrossKobo)}
          </p>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <p className="text-xs font-semibold text-on-surface-variant">Total ₦10 App Fees</p>
          <p className="font-metric text-2xl font-bold text-on-surface tabular-nums mt-1">
            {loading ? '—' : formatKoboToNaira(totalAppFeesKobo)}
          </p>
        </div>
      </section>

      {/* Payment Method Breakdown + Status Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant">
            <h2 className="font-headline text-sm font-bold text-on-surface">
              Completed Trips by Payment Method
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                  <th className="px-5 py-2.5">Payment Method</th>
                  <th className="px-5 py-2.5 text-right">Trips</th>
                  <th className="px-5 py-2.5 text-right">Gross Fare</th>
                  <th className="px-5 py-2.5 text-right">App Fee (₦10)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {(data?.byPaymentMethod ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-center text-on-surface-variant">
                      No completed trips recorded yet.
                    </td>
                  </tr>
                ) : (
                  (data?.byPaymentMethod ?? []).map((row) => (
                    <tr key={row.paymentMethod}>
                      <td className="px-5 py-3 font-semibold text-on-surface">
                        {row.paymentMethod === 'WALLET' ? 'Student Wallet' : 'Direct Cash'}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {row.count.toLocaleString('en-NG')}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums font-medium">
                        {formatKoboToNaira(row.totalFareKobo)}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-primary font-semibold">
                        {formatKoboToNaira(row.totalAppFeeKobo)}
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
              Trips by Lifecycle Status
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                  <th className="px-5 py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right">Count</th>
                  <th className="px-5 py-2.5 text-right">Quoted Fare Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {(data?.byStatus ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-6 text-center text-on-surface-variant">
                      No trips created yet.
                    </td>
                  </tr>
                ) : (
                  (data?.byStatus ?? []).map((row) => (
                    <tr key={row.status}>
                      <td className="px-5 py-3 font-medium text-on-surface">{row.status}</td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {row.count.toLocaleString('en-NG')}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-on-surface-variant">
                        {formatKoboToNaira(row.totalFareKobo)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Top Campus Routes */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant">
          <h2 className="font-headline text-sm font-bold text-on-surface">
            Top Campus Corridors (Completed Rides)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-5 py-2.5">Origin Zone</th>
                <th className="px-5 py-2.5">Destination Zone</th>
                <th className="px-5 py-2.5 text-right">Completed Rides</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {(data?.topRoutes ?? []).length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-on-surface-variant">
                    Completed campus routes will rank here once rides finish.
                  </td>
                </tr>
              ) : (
                (data?.topRoutes ?? []).map((route, idx) => (
                  <tr key={`${route.originZone}-${route.destinationZone}-${idx}`}>
                    <td className="px-5 py-3 font-medium text-on-surface">{route.originZone}</td>
                    <td className="px-5 py-3 font-medium text-on-surface">
                      {route.destinationZone}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-primary">
                      {route.completedRides.toLocaleString('en-NG')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
