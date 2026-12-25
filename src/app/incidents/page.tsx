'use client';

import dynamic from 'next/dynamic';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, Refresh, ShieldAlert, Xmark } from 'iconoir-react';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import type { MotionReplayPoint } from '@/components/MotionReplayMap';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira, formatTimestamp } from '@/lib/format';

const MotionReplayMap = dynamic(() => import('@/components/MotionReplayMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[380px] rounded-md border border-outline-variant bg-surface-variant flex items-center justify-center text-sm text-on-surface-variant">
      Loading motion telemetry replay map...
    </div>
  ),
});

interface IncidentSummaryRow {
  id: string;
  severity: 'SOS' | 'SAFETY_REPORT';
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED';
  description: string | null;
  triggerLat: number | null;
  triggerLng: number | null;
  tripSummary: {
    id: string;
    status: string;
    route: string;
    createdAt: string;
  };
  createdAt: string;
  resolvedAt: string | null;
}

interface BreakGlassDossier {
  incident: {
    id: string;
    severity: string;
    status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED';
    description: string | null;
    triggerLat: number | null;
    triggerLng: number | null;
    createdAt: string;
  };
  trip: {
    id: string;
    status: string;
    pickupLabel: string;
    pickupLat: number;
    pickupLng: number;
    dropoffLabel: string;
    dropoffLat: number;
    dropoffLng: number;
    fareKobo: number;
    paymentMethod: string;
    pinVerifiedAt: string | null;
    startedAt: string | null;
    completedAt: string | null;
    student: {
      id: string;
      fullName: string | null;
      email: string;
      phone: string | null;
      studentProfile: {
        faculty: string | null;
        idType: string | null;
        idNumber: string | null;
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
  motionReplay: MotionReplayPoint[];
}

type StatusTab = 'ALL' | 'OPEN' | 'INVESTIGATING' | 'RESOLVED';

export default function SafetyIncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusTab>('ALL');

  // Break-glass modal state
  const [inspectTarget, setInspectTarget] = useState<IncidentSummaryRow | null>(null);
  const [inspectReason, setInspectReason] = useState('');
  const [inspecting, setInspecting] = useState(false);

  // Active unlocked dossier
  const [dossier, setDossier] = useState<BreakGlassDossier | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadIncidents = useCallback(async (tab: StatusTab) => {
    setLoading(true);
    setError(null);
    try {
      const qs = tab === 'ALL' ? '' : `?status=${tab}`;
      const res = await apiFetch<IncidentSummaryRow[]>(`/admin/incidents${qs}`);
      setIncidents(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load safety incidents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadIncidents(statusFilter);
  }, [statusFilter, loadIncidents]);

  useRealtime(['incidents'], () => {
    void loadIncidents(statusFilter);
  });

  async function handleBreakGlassSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inspectTarget) return;
    setInspecting(true);
    setError(null);
    setStatusMessage(null);
    try {
      const result = await apiFetch<BreakGlassDossier>(
        `/admin/incidents/${inspectTarget.id}/inspect-trip`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: inspectReason.trim() }),
        },
      );
      setDossier(result);
      setInspectTarget(null);
      setInspectReason('');
      setStatusMessage(
        `Break-glass inspection logged to immutable audit_logs for Incident ${result.incident.id.slice(0, 8)}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Break-glass inspection failed');
    } finally {
      setInspecting(false);
    }
  }

  async function handleUpdateIncidentStatus(nextStatus: 'INVESTIGATING' | 'RESOLVED') {
    if (!dossier) return;
    if (resolutionNote.trim().length < 4) {
      setError('Enter an investigation or resolution note (at least 4 characters).');
      return;
    }

    setUpdatingStatus(true);
    setError(null);
    setStatusMessage(null);
    try {
      await apiFetch(`/admin/incidents/${dossier.incident.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          resolutionNote: resolutionNote.trim(),
        }),
      });
      setStatusMessage(
        nextStatus === 'RESOLVED'
          ? 'Incident marked RESOLVED. Break-glass trip access is now locked again.'
          : 'Incident status updated to INVESTIGATING.',
      );
      setResolutionNote('');
      if (nextStatus === 'RESOLVED') {
        setDossier(null);
      } else {
        setDossier((prev) =>
          prev ? { ...prev, incident: { ...prev.incident, status: 'INVESTIGATING' } } : null,
        );
      }
      await loadIncidents(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update incident status');
    } finally {
      setUpdatingStatus(false);
    }
  }

  const totalMotionDistanceMeters = useMemo(() => {
    if (!dossier) return 0;
    return dossier.motionReplay.reduce((sum, pt) => sum + pt.distanceDeltaMeters, 0);
  }, [dossier]);

  return (
    <AdminShell
      title="Safety Incidents & Break-Glass Motion Replay"
      subtitle="Respond to campus SOS alerts and inspect private trip movement trails with mandatory immutable audit logging"
      actions={
        <button
          type="button"
          onClick={() => void loadIncidents(statusFilter)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
        >
          <Refresh width={14} height={14} strokeWidth={2} />
          Refresh Alerts
        </button>
      }
    >
      <div className="bg-surface-variant border border-outline-variant rounded-md px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-on-surface">
        <Lock width={15} height={15} className="text-primary shrink-0" aria-hidden="true" />
        <span>
          Privacy Control: Individual student/biker identities and GPS motion trails stay sealed
          until FUD Security invokes audited Break-Glass Inspection on an OPEN or INVESTIGATING
          incident.
        </span>
      </div>

      {error && (
        <div className="bg-danger-container text-on-danger-container border border-danger/30 rounded-md px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="bg-success-container text-on-success-container border border-success/40 rounded-md px-4 py-3 text-sm font-medium">
          {statusMessage}
        </div>
      )}

      {/* Unlocked Break-Glass Security Investigation Dossier */}
      {dossier && (
        <section className="bg-surface border-2 border-primary rounded-md overflow-hidden">
          <div className="px-5 py-4 bg-primary-dark text-on-primary-dark flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert width={18} height={18} />
              <div>
                <h2 className="font-headline text-sm font-bold">
                  Audited Break-Glass Dossier · {dossier.incident.severity} (
                  {dossier.incident.status})
                </h2>
                <p className="text-xs text-primary-container">
                  Trip {dossier.trip.id} · {dossier.trip.pickupLabel} → {dossier.trip.dropoffLabel}{' '}
                  · {dossier.motionReplay.length} motion samples (
                  {Math.round(totalMotionDistanceMeters)}m recorded)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDossier(null)}
              className="px-3 py-1.5 bg-primary text-on-primary rounded-sm text-xs font-semibold hover:brightness-110"
            >
              Close Dossier
            </button>
          </div>

          <div className="p-5 flex flex-col gap-5">
            {/* Student + Biker + Trip cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="border border-outline-variant rounded-md p-4">
                <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                  Student Passenger
                </p>
                <p className="text-sm font-bold text-on-surface mt-1">
                  {dossier.trip.student.fullName ?? dossier.trip.student.email}
                </p>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {dossier.trip.student.phone ?? 'No phone'} · {dossier.trip.student.email}
                </p>
                {dossier.trip.student.studentProfile && (
                  <p className="text-xs text-on-surface-variant mt-1">
                    {dossier.trip.student.studentProfile.faculty ?? 'Faculty N/A'} ·{' '}
                    {dossier.trip.student.studentProfile.idType}:{' '}
                    <span className="font-mono">{dossier.trip.student.studentProfile.idNumber}</span>
                  </p>
                )}
                <div className="mt-3 pt-2.5 border-t border-outline-variant">
                  <p className="text-xs font-semibold text-on-surface">Trusted Contacts</p>
                  {dossier.trip.student.trustedContacts.length === 0 ? (
                    <p className="text-xs text-muted mt-1">None registered</p>
                  ) : (
                    <ul className="mt-1 space-y-1">
                      {dossier.trip.student.trustedContacts.map((tc, i) => (
                        <li key={i} className="text-xs text-on-surface-variant">
                          <span className="font-semibold text-on-surface">{tc.name}</span> (
                          {tc.relationship}) — <span className="font-mono">{tc.phone}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="border border-outline-variant rounded-md p-4">
                <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                  Assigned Biker
                </p>
                {dossier.trip.biker ? (
                  <>
                    <p className="text-sm font-bold text-on-surface mt-1">
                      {dossier.trip.biker.fullName ?? dossier.trip.biker.email}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {dossier.trip.biker.phone ?? 'No phone'} · {dossier.trip.biker.email}
                    </p>
                    <div className="mt-2.5 space-y-1 text-xs">
                      <p>
                        Plate:{' '}
                        <span className="font-mono font-bold text-on-surface">
                          {dossier.trip.biker.bikerProfile?.plateNumber ?? 'N/A'}
                        </span>
                      </p>
                      <p>
                        Security Badge:{' '}
                        <span className="font-mono font-semibold text-primary">
                          {dossier.trip.biker.bikerProfile?.securityBadgeNo ?? 'Unassigned'}
                        </span>
                      </p>
                      <p>
                        Verification:{' '}
                        <span className="font-semibold">
                          {dossier.trip.biker.bikerProfile?.verificationStatus ?? 'N/A'}
                        </span>
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted mt-2">No biker assigned to this trip.</p>
                )}
              </div>

              <div className="border border-outline-variant rounded-md p-4">
                <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                  Incident &amp; Trip Timeline
                </p>
                <p className="text-xs text-on-surface mt-1.5 font-medium">
                  {dossier.incident.description ?? 'Emergency SOS triggered'}
                </p>
                <dl className="mt-2.5 space-y-1 text-xs text-on-surface-variant">
                  <div className="flex justify-between">
                    <dt>Fare &amp; Payment</dt>
                    <dd className="font-semibold text-on-surface tabular-nums">
                      {formatKoboToNaira(dossier.trip.fareKobo)} ({dossier.trip.paymentMethod})
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>PIN Verified</dt>
                    <dd className="tabular-nums">{formatTimestamp(dossier.trip.pinVerifiedAt)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Trip Started</dt>
                    <dd className="tabular-nums">{formatTimestamp(dossier.trip.startedAt)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Alert Filed</dt>
                    <dd className="tabular-nums">{formatTimestamp(dossier.incident.createdAt)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Interactive Motion Trail Map & Timeline Replay */}
            <div>
              <h3 className="font-headline text-sm font-bold text-on-surface mb-2">
                Full Recorded GPS Motion Trail Replay
              </h3>
              <MotionReplayMap
                pickup={{
                  lat: dossier.trip.pickupLat,
                  lng: dossier.trip.pickupLng,
                  label: dossier.trip.pickupLabel,
                }}
                dropoff={{
                  lat: dossier.trip.dropoffLat,
                  lng: dossier.trip.dropoffLng,
                  label: dossier.trip.dropoffLabel,
                }}
                sosTrigger={
                  dossier.incident.triggerLat !== null && dossier.incident.triggerLng !== null
                    ? { lat: dossier.incident.triggerLat, lng: dossier.incident.triggerLng }
                    : null
                }
                motionReplay={dossier.motionReplay}
              />
            </div>

            {/* Security Resolution Action Bar */}
            <div className="border-t border-outline-variant pt-4 flex flex-col md:flex-row items-stretch md:items-end gap-3">
              <div className="flex-1">
                <label
                  htmlFor="resolutionNote"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Security Investigation / Resolution Note (recorded to audit_logs)
                </label>
                <input
                  id="resolutionNote"
                  type="text"
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="e.g. Campus patrol met student at Gate 3; student confirmed safe."
                  className="w-full h-10 px-3 border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {dossier.incident.status === 'OPEN' && (
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => void handleUpdateIncidentStatus('INVESTIGATING')}
                    className="h-10 px-4 bg-accent text-on-accent rounded-md text-xs font-bold hover:brightness-95 disabled:opacity-50"
                  >
                    Mark Investigating
                  </button>
                )}
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleUpdateIncidentStatus('RESOLVED')}
                  className="h-10 px-4 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark disabled:opacity-50"
                >
                  Resolve &amp; Seal Trip
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Status filter tabs */}
      <div className="inline-flex items-center bg-surface border border-outline-variant rounded-md p-1 gap-1 self-start">
        {(['ALL', 'OPEN', 'INVESTIGATING', 'RESOLVED'] as StatusTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              statusFilter === tab
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tab === 'ALL' ? 'All Incidents' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Incidents Queue Table */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-5 py-3">Severity &amp; Status</th>
                <th className="px-5 py-3">Trip Route Summary</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Filed At</th>
                <th className="px-5 py-3 text-right">Security Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-on-surface-variant">
                    Loading safety incidents...
                  </td>
                </tr>
              ) : incidents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-on-surface-variant">
                    No campus safety incidents match this filter.
                  </td>
                </tr>
              ) : (
                incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-background/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-sm text-xs font-bold ${
                            inc.severity === 'SOS'
                              ? 'bg-danger text-on-danger'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {inc.severity}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-sm text-xs font-semibold ${
                            inc.status === 'RESOLVED'
                              ? 'bg-success-container text-on-success-container'
                              : inc.status === 'INVESTIGATING'
                                ? 'bg-accent-container text-on-accent-container'
                                : 'bg-danger-container text-on-danger-container'
                          }`}
                        >
                          {inc.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-on-surface">{inc.tripSummary.route}</p>
                      <p className="font-mono text-xs text-muted">
                        Trip {inc.tripSummary.id.slice(0, 10)} · {inc.tripSummary.status}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-xs text-on-surface-variant max-w-sm">
                      {inc.description ?? 'Emergency SOS triggered'}
                    </td>
                    <td className="px-5 py-3 text-xs tabular-nums text-on-surface-variant">
                      {formatTimestamp(inc.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {inc.status !== 'RESOLVED' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setInspectTarget(inc);
                            setInspectReason('');
                          }}
                          className="px-3 py-1.5 bg-primary text-on-primary rounded-sm text-xs font-semibold hover:bg-primary-dark"
                        >
                          Break-Glass Inspect Trip
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-muted">
                          Sealed (Resolved {formatTimestamp(inc.resolvedAt)})
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mandatory Break-Glass Reason Modal */}
      {inspectTarget && (
        <div
          className="fixed inset-0 z-50 bg-on-background/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-surface border border-outline-variant rounded-md shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-base font-bold text-on-surface">
                  Confirm Audited Break-Glass Inspection
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {inspectTarget.severity} · {inspectTarget.tripSummary.route}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectTarget(null)}
                aria-label="Close dialog"
                className="p-1.5 rounded-sm text-on-surface-variant hover:bg-surface-variant"
              >
                <Xmark width={16} height={16} />
              </button>
            </div>

            <form onSubmit={handleBreakGlassSubmit} className="p-5 flex flex-col gap-4">
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Unsealing private trip identities, student trusted contacts, and full GPS movement
                telemetry immediately appends your Security User ID, timestamp, IP address, and
                stated reason to the immutable MySQL <code className="font-mono">audit_logs</code>{' '}
                table.
              </p>

              <div>
                <label
                  htmlFor="breakGlassReason"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  Official Investigation Reason (min 8 characters)
                </label>
                <textarea
                  id="breakGlassReason"
                  rows={3}
                  required
                  minLength={8}
                  value={inspectReason}
                  onChange={(e) => setInspectReason(e.target.value)}
                  placeholder="Active SOS response: dispatching campus patrol to verify student safety and biker plate."
                  className="w-full p-3 border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setInspectTarget(null)}
                  className="px-4 py-2 border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inspecting || inspectReason.trim().length < 8}
                  className="px-4 py-2 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark disabled:opacity-50"
                >
                  {inspecting ? 'Logging & Unsealing...' : 'Log Audit & Inspect Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
