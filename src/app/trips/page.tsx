'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';
import { Refresh, Search, ShieldCheck, Xmark } from 'iconoir-react';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import type { MotionReplayPoint } from '@/components/MotionReplayMap';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira, formatTimestamp } from '@/lib/format';

const MotionReplayMap = dynamic(() => import('@/components/MotionReplayMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[380px] rounded-md border border-outline-variant bg-surface-variant flex items-center justify-center text-sm text-on-surface-variant">
      Loading trip GPS motion trail replay...
    </div>
  ),
});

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

interface AdminTripListItem {
  id: string;
  status: string;
  pickupLabel: string;
  dropoffLabel: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  fareKobo: number;
  appFeeKobo: number;
  paymentMethod: 'WALLET' | 'CASH' | string;
  estMinutes: number;
  studentRating: number | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  student: {
    fullName: string | null;
    email: string;
    faculty: string | null;
  };
  biker: {
    fullName: string | null;
    plateNumber: string | null;
    securityBadgeNo: string | null;
  } | null;
  motionPointsCount: number;
  incidentsCount: number;
}

interface AdminTripsListResponse {
  totalCount: number;
  trips: AdminTripListItem[];
}

interface AdminTripDetailResponse {
  trip: {
    id: string;
    status: string;
    pickupLabel: string;
    pickupLat: number;
    pickupLng: number;
    dropoffLabel: string;
    dropoffLat: number;
    dropoffLng: number;
    originZone: { id: string; code: string; name: string } | null;
    destinationZone: { id: string; code: string; name: string } | null;
    fareKobo: number;
    appFeeKobo: number;
    estMinutes: number;
    paymentMethod: 'WALLET' | 'CASH' | string;
    studentRating: number | null;
    studentRatingNote: string | null;
    cancelReason: string | null;
    createdAt: string;
    matchedAt: string | null;
    arrivedAt: string | null;
    pinVerifiedAt: string | null;
    startedAt: string | null;
    completedAt: string | null;
    cancelledAt: string | null;
    student: {
      id: string;
      fullName: string | null;
      email: string;
      phone: string | null;
      studentProfile: {
        faculty: string | null;
        idType: string | null;
        idNumber: string | null;
        verificationStatus: string;
      } | null;
      trustedContacts: Array<{
        name: string;
        relationship: string;
        phone: string;
      }>;
    };
    biker: {
      id: string;
      fullName: string | null;
      email: string;
      phone: string | null;
      bikerProfile: {
        plateNumber: string | null;
        securityBadgeNo: string | null;
        verificationStatus: string;
      } | null;
    } | null;
  };
  incidents: Array<{
    id: string;
    severity: string;
    status: string;
    description: string | null;
    triggerLat: number | null;
    triggerLng: number | null;
    createdAt: string;
    resolvedAt: string | null;
  }>;
  motionReplay: MotionReplayPoint[];
}

const TRIP_STATUSES = [
  'ALL',
  'MATCHING',
  'ASSIGNED',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;

function statusTone(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-success-container text-on-success-container';
    case 'IN_PROGRESS':
    case 'ASSIGNED':
    case 'ARRIVED':
      return 'bg-accent-container text-on-accent-container';
    case 'MATCHING':
    case 'REQUESTED':
      return 'bg-warning-container text-on-warning-container';
    case 'CANCELLED':
      return 'bg-danger-container text-on-danger-container';
    default:
      return 'bg-surface-variant text-on-surface-variant';
  }
}

export default function TripsPage() {
  const [summary, setSummary] = useState<TripsSummaryResponse | null>(null);
  const [tripsData, setTripsData] = useState<AdminTripsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [tripDetail, setTripDetail] = useState<AdminTripDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadTripsList = useCallback(
    async (opts?: { status?: string; payment?: string; search?: string }) => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        const st = opts?.status ?? statusFilter;
        const pm = opts?.payment ?? paymentFilter;
        const q = (opts?.search ?? appliedSearch).trim();
        if (st && st !== 'ALL') params.set('status', st);
        if (pm && pm !== 'ALL') params.set('paymentMethod', pm);
        if (q) params.set('search', q);
        params.set('limit', '60');

        const res = await apiFetch<AdminTripsListResponse>(`/admin/trips?${params.toString()}`);
        setTripsData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load trips list');
      } finally {
        setLoadingList(false);
      }
    },
    [statusFilter, paymentFilter, appliedSearch],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, listRes] = await Promise.all([
        apiFetch<TripsSummaryResponse>('/admin/trips/summary'),
        apiFetch<AdminTripsListResponse>('/admin/trips?limit=60'),
      ]);
      setSummary(summaryRes);
      setTripsData(listRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trips data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useRealtime(['trips', 'incidents'], () => {
    void loadTripsList();
  });

  useEffect(() => {
    // Skip duplicate initial fetch while summary + list are still hydrating
    if (loading) return;
    void loadTripsList();
  }, [statusFilter, paymentFilter, appliedSearch, loading, loadTripsList]);

  const handleInspectTrip = useCallback(async (tripId: string) => {
    setSelectedTripId(tripId);
    setLoadingDetail(true);
    setDetailError(null);
    try {
      const detail = await apiFetch<AdminTripDetailResponse>(
        `/admin/trips/${encodeURIComponent(tripId)}`,
      );
      setTripDetail(detail);
    } catch (err) {
      setTripDetail(null);
      setDetailError(err instanceof Error ? err.message : 'Unable to load trip details');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const totalTrips = (summary?.byStatus ?? []).reduce((sum, row) => sum + row.count, 0);
  const completedRow = (summary?.byStatus ?? []).find((r) => r.status === 'COMPLETED');
  const completedCount = completedRow?.count ?? 0;
  const completedGrossKobo = completedRow?.totalFareKobo ?? 0;
  const totalAppFeesKobo = (summary?.byPaymentMethod ?? []).reduce(
    (sum, row) => sum + row.totalAppFeeKobo,
    0,
  );

  const primaryIncidentTrigger =
    tripDetail?.incidents.find((inc) => inc.triggerLat !== null && inc.triggerLng !== null) ??
    null;

  return (
    <AdminShell
      title="Campus Trips & Security Inspector"
      subtitle="Browse and inspect any trip with full GPS motion trail replay, plus aggregated route and fare volume"
      actions={
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
        >
          <Refresh width={14} height={14} strokeWidth={2} />
          Refresh
        </button>
      }
    >
      {/* Audited Security Oversight Notice */}
      <div className="bg-surface-variant border border-outline-variant rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            width={16}
            height={16}
            className="text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-xs font-medium text-on-surface">
            Security &amp; Super Admin can inspect any trip and replay its GPS route. Every trip
            opened is recorded to the append-only Audit Log.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <Link href="/audit-log" className="text-xs font-semibold text-primary hover:underline">
            View Audit Log
          </Link>
          <Link href="/incidents" className="text-xs font-semibold text-primary hover:underline">
            Open Incidents →
          </Link>
        </div>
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

      {/* Selected Trip Full Inspector + GPS Motion Replay */}
      {selectedTripId && (
        <section className="bg-surface border border-primary/40 rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant bg-background/60 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-sm font-bold text-on-surface">
                  Trip Inspector
                </h2>
                <span className="font-mono text-xs text-on-surface-variant">{selectedTripId}</span>
                {tripDetail && (
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-semibold ${statusTone(tripDetail.trip.status)}`}
                  >
                    {tripDetail.trip.status}
                  </span>
                )}
              </div>
              {tripDetail && (
                <p className="text-xs text-on-surface-variant mt-1">
                  {tripDetail.trip.pickupLabel} → {tripDetail.trip.dropoffLabel}
                  {tripDetail.trip.originZone && tripDetail.trip.destinationZone
                    ? ` (${tripDetail.trip.originZone.name} → ${tripDetail.trip.destinationZone.name})`
                    : ''}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedTripId(null);
                setTripDetail(null);
                setDetailError(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-outline-variant bg-surface rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant"
            >
              <Xmark width={14} height={14} strokeWidth={2} />
              Close
            </button>
          </div>

          <div className="p-5 flex flex-col gap-5">
            {loadingDetail ? (
              <div className="py-10 text-center text-sm text-on-surface-variant">
                Loading trip dossier and recorded GPS motion breadcrumbs...
              </div>
            ) : detailError ? (
              <div className="bg-danger-container text-on-danger-container border border-danger/30 rounded-md px-4 py-3 text-sm font-medium">
                {detailError}
              </div>
            ) : tripDetail ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Student Details */}
                  <div className="border border-outline-variant rounded-md p-4">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                      Passenger (Student)
                    </p>
                    <p className="text-sm font-bold text-on-surface mt-1">
                      {tripDetail.trip.student.fullName ?? tripDetail.trip.student.email}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {tripDetail.trip.student.phone ?? 'No phone'} · {tripDetail.trip.student.email}
                    </p>
                    {tripDetail.trip.student.studentProfile && (
                      <div className="mt-2 space-y-0.5 text-xs text-on-surface-variant">
                        <p>
                          Faculty:{' '}
                          <span className="font-medium text-on-surface">
                            {tripDetail.trip.student.studentProfile.faculty ?? 'Unspecified'}
                          </span>
                        </p>
                        {tripDetail.trip.student.studentProfile.idNumber && (
                          <p>
                            {tripDetail.trip.student.studentProfile.idType ?? 'ID'}:{' '}
                            <span className="font-mono font-medium text-on-surface">
                              {tripDetail.trip.student.studentProfile.idNumber}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                    {tripDetail.trip.student.trustedContacts.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-outline-variant">
                        <p className="text-xs font-semibold text-on-surface">Trusted Contacts</p>
                        <ul className="mt-1 space-y-1">
                          {tripDetail.trip.student.trustedContacts.map((tc, i) => (
                            <li key={i} className="text-xs text-on-surface-variant">
                              <span className="font-medium text-on-surface">{tc.name}</span> (
                              {tc.relationship}) — <span className="font-mono">{tc.phone}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Assigned Biker */}
                  <div className="border border-outline-variant rounded-md p-4">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                      Assigned Biker
                    </p>
                    {tripDetail.trip.biker ? (
                      <>
                        <p className="text-sm font-bold text-on-surface mt-1">
                          {tripDetail.trip.biker.fullName ?? tripDetail.trip.biker.email}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {tripDetail.trip.biker.phone ?? 'No phone'} ·{' '}
                          {tripDetail.trip.biker.email}
                        </p>
                        <div className="mt-2.5 space-y-1 text-xs text-on-surface-variant">
                          <p>
                            Plate:{' '}
                            <span className="font-mono font-bold text-on-surface">
                              {tripDetail.trip.biker.bikerProfile?.plateNumber ?? 'N/A'}
                            </span>
                          </p>
                          <p>
                            Security Badge:{' '}
                            <span className="font-mono font-semibold text-primary">
                              {tripDetail.trip.biker.bikerProfile?.securityBadgeNo ?? 'Unassigned'}
                            </span>
                          </p>
                          <p>
                            Verification:{' '}
                            <span className="font-semibold text-on-surface">
                              {tripDetail.trip.biker.bikerProfile?.verificationStatus ?? 'N/A'}
                            </span>
                          </p>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-muted mt-2">
                        No biker was assigned to this trip.
                      </p>
                    )}
                  </div>

                  {/* Fare, Timeline & Incidents */}
                  <div className="border border-outline-variant rounded-md p-4">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                      Fare &amp; Trip Timeline
                    </p>
                    <dl className="mt-2 space-y-1 text-xs text-on-surface-variant">
                      <div className="flex justify-between gap-2">
                        <dt>Fare / Payment</dt>
                        <dd className="font-semibold text-on-surface tabular-nums">
                          {formatKoboToNaira(tripDetail.trip.fareKobo)} (
                          {tripDetail.trip.paymentMethod})
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>App Fee (Biker)</dt>
                        <dd className="font-semibold text-primary tabular-nums">
                          {formatKoboToNaira(tripDetail.trip.appFeeKobo)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Requested</dt>
                        <dd className="tabular-nums">
                          {formatTimestamp(tripDetail.trip.createdAt)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>PIN Verified / Started</dt>
                        <dd className="tabular-nums">
                          {tripDetail.trip.startedAt
                            ? formatTimestamp(tripDetail.trip.startedAt)
                            : '—'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{tripDetail.trip.cancelledAt ? 'Cancelled' : 'Completed'}</dt>
                        <dd className="tabular-nums">
                          {tripDetail.trip.cancelledAt
                            ? formatTimestamp(tripDetail.trip.cancelledAt)
                            : tripDetail.trip.completedAt
                              ? formatTimestamp(tripDetail.trip.completedAt)
                              : '—'}
                        </dd>
                      </div>
                      {tripDetail.trip.studentRating !== null && (
                        <div className="flex justify-between gap-2">
                          <dt>Student Rating</dt>
                          <dd className="font-semibold text-on-surface tabular-nums">
                            {tripDetail.trip.studentRating} / 5
                          </dd>
                        </div>
                      )}
                    </dl>
                    {tripDetail.trip.cancelReason && (
                      <p className="mt-2 pt-2 border-t border-outline-variant text-xs text-on-danger-container">
                        Cancel reason: {tripDetail.trip.cancelReason}
                      </p>
                    )}
                    {tripDetail.incidents.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-outline-variant">
                        <p className="text-xs font-semibold text-danger">
                          {tripDetail.incidents.length} Safety Incident(s)
                        </p>
                        {tripDetail.incidents.map((inc) => (
                          <p key={inc.id} className="text-xs text-on-surface-variant mt-0.5">
                            [{inc.severity} · {inc.status}] {inc.description ?? 'Alert filed'}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Full GPS Motion Trail Replay */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-headline text-sm font-bold text-on-surface">
                      Recorded GPS Route &amp; Motion Trail ({tripDetail.motionReplay.length}{' '}
                      samples)
                    </h3>
                    <span className="text-xs text-on-surface-variant">
                      Logged to Audit Trail
                    </span>
                  </div>
                  <MotionReplayMap
                    pickup={{
                      lat: tripDetail.trip.pickupLat,
                      lng: tripDetail.trip.pickupLng,
                      label: tripDetail.trip.pickupLabel,
                    }}
                    dropoff={{
                      lat: tripDetail.trip.dropoffLat,
                      lng: tripDetail.trip.dropoffLng,
                      label: tripDetail.trip.dropoffLabel,
                    }}
                    sosTrigger={
                      primaryIncidentTrigger &&
                      primaryIncidentTrigger.triggerLat !== null &&
                      primaryIncidentTrigger.triggerLng !== null
                        ? {
                            lat: primaryIncidentTrigger.triggerLat,
                            lng: primaryIncidentTrigger.triggerLng,
                          }
                        : null
                    }
                    motionReplay={tripDetail.motionReplay}
                  />
                </div>
              </>
            ) : null}
          </div>
        </section>
      )}

      {/* All Trips Directory (Filter & Inspect Any Trip) */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-sm font-bold text-on-surface">
              All Campus &amp; Off-Campus Trips
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Showing {tripsData?.trips.length ?? 0} of{' '}
              {(tripsData?.totalCount ?? 0).toLocaleString('en-NG')} matching trips
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedSearch(searchInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search
                width={14}
                height={14}
                className="text-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Route, plate, student, or trip ID..."
                aria-label="Search trips"
                className="h-9 pl-8 pr-3 w-56 border border-outline-variant rounded-md text-xs bg-surface text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <select
              aria-label="Filter by trip status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 border border-outline-variant rounded-md text-xs font-medium bg-surface text-on-surface focus:outline-none focus:border-primary"
            >
              {TRIP_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'All Statuses' : st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment method"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="h-9 px-2.5 border border-outline-variant rounded-md text-xs font-medium bg-surface text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">All Payments</option>
              <option value="WALLET">Wallet</option>
              <option value="CASH">Cash</option>
            </select>

            <button
              type="submit"
              className="h-9 px-3 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark"
            >
              Search
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-4 py-2.5">Route &amp; Created</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Student</th>
                <th className="px-4 py-2.5">Biker &amp; Plate</th>
                <th className="px-4 py-2.5 text-right">Fare</th>
                <th className="px-4 py-2.5 text-right">GPS Points</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading || loadingList ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-on-surface-variant">
                    Loading trips...
                  </td>
                </tr>
              ) : (tripsData?.trips ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-on-surface-variant">
                    No trips match the selected filters.
                  </td>
                </tr>
              ) : (
                (tripsData?.trips ?? []).map((trip) => {
                  const isOpen = selectedTripId === trip.id;
                  return (
                    <tr
                      key={trip.id}
                      className={isOpen ? 'bg-accent-container/35' : 'hover:bg-background/60'}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-on-surface">
                          {trip.pickupLabel} → {trip.dropoffLabel}
                        </p>
                        <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                          <span className="font-mono">{trip.id.slice(0, 12)}</span> ·{' '}
                          {formatTimestamp(trip.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-semibold ${statusTone(trip.status)}`}
                        >
                          {trip.status}
                        </span>
                        {trip.incidentsCount > 0 && (
                          <span className="ml-1.5 inline-flex px-1.5 py-0.5 rounded-sm text-[11px] font-bold bg-danger-container text-on-danger-container">
                            SOS ({trip.incidentsCount})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-on-surface">
                          {trip.student.fullName ?? trip.student.email}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {trip.student.faculty ?? trip.student.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {trip.biker ? (
                          <>
                            <p className="font-medium text-on-surface">
                              {trip.biker.fullName ?? 'Verified Biker'}
                            </p>
                            <p className="font-mono text-xs text-on-surface-variant">
                              {trip.biker.plateNumber ?? 'Unassigned'}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-muted">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className="font-semibold text-on-surface">
                          {formatKoboToNaira(trip.fareKobo)}
                        </p>
                        <p className="text-xs text-on-surface-variant">{trip.paymentMethod}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-xs text-on-surface-variant">
                        {trip.motionPointsCount.toLocaleString('en-NG')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleInspectTrip(trip.id)}
                          className={`px-3 py-1.5 rounded-sm text-xs font-semibold border transition-colors ${
                            isOpen
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface text-on-surface border-outline-variant hover:border-primary hover:text-primary'
                          }`}
                        >
                          {isOpen ? 'Viewing' : 'View Trip'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Aggregated Payment Method Breakdown + Status Breakdown */}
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
                {(summary?.byPaymentMethod ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-center text-on-surface-variant">
                      No completed trips recorded yet.
                    </td>
                  </tr>
                ) : (
                  (summary?.byPaymentMethod ?? []).map((row) => (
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
                {(summary?.byStatus ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-6 text-center text-on-surface-variant">
                      No trips created yet.
                    </td>
                  </tr>
                ) : (
                  (summary?.byStatus ?? []).map((row) => (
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
              {(summary?.topRoutes ?? []).length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-on-surface-variant">
                    Completed campus routes will rank here once rides finish.
                  </td>
                </tr>
              ) : (
                (summary?.topRoutes ?? []).map((route, idx) => (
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
