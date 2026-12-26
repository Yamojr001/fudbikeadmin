'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Refresh, Search, Xmark } from 'iconoir-react';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import { apiFetch, resolveApiUrl } from '@/lib/api';
import { formatTimestamp } from '@/lib/format';

interface BikerProfileData {
  vehicleType?: 'MOTORCYCLE' | 'TRICYCLE';
  plateNumber: string | null;
  ninNumber: string | null;
  securityBadgeNo: string | null;
  verificationStatus: 'UNSUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejectionNote: string | null;
  ratingAvg: number;
  verifiedAt: string | null;
  ninPhotoUrl: string | null;
  papersPhotoUrl: string | null;
  clearancePhotoUrl: string | null;
}

interface BikerRecord {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';
  createdAt: string;
  profile: BikerProfileData | null;
}

type FilterTab = 'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED';
type ModalMode = 'VERIFY' | 'REJECT' | 'SUSPEND' | 'DOCS';

export default function BikersVerificationPage() {
  const [bikers, setBikers] = useState<BikerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [selectedBiker, setSelectedBiker] = useState<BikerRecord | null>(null);
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [badgeNo, setBadgeNo] = useState('');
  const [noteOrReason, setNoteOrReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBikers = useCallback(async (filter: FilterTab) => {
    setLoading(true);
    setError(null);
    try {
      const qs = filter === 'ALL' ? '' : `?status=${filter}`;
      const data = await apiFetch<BikerRecord[]>(`/admin/bikers${qs}`);
      setBikers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load biker roster');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBikers(activeFilter);
  }, [activeFilter, loadBikers]);

  useRealtime(['bikers'], () => {
    void loadBikers(activeFilter);
  });

  const filteredBikers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return bikers;
    return bikers.filter(
      (b) =>
        (b.fullName?.toLowerCase().includes(q) ?? false) ||
        b.email.toLowerCase().includes(q) ||
        (b.phone?.toLowerCase().includes(q) ?? false) ||
        (b.profile?.plateNumber?.toLowerCase().includes(q) ?? false) ||
        (b.profile?.securityBadgeNo?.toLowerCase().includes(q) ?? false),
    );
  }, [bikers, searchQuery]);

  function openModal(biker: BikerRecord, mode: ModalMode) {
    setSelectedBiker(biker);
    setModalMode(mode);
    setBadgeNo(
      biker.profile?.securityBadgeNo ??
        `FUD-SEC-${String(Math.floor(100 + Math.random() * 899))}`,
    );
    setNoteOrReason('');
    setError(null);
  }

  function closeModal() {
    setSelectedBiker(null);
    setModalMode(null);
    setNoteOrReason('');
  }

  async function handleActionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBiker || !modalMode || modalMode === 'DOCS') return;

    setSubmitting(true);
    setError(null);
    setStatusMessage(null);
    try {
      if (modalMode === 'VERIFY') {
        await apiFetch(`/admin/bikers/${selectedBiker.id}/verify`, {
          method: 'POST',
          body: JSON.stringify({
            securityBadgeNo: badgeNo.trim().toUpperCase(),
            note: noteOrReason.trim() || undefined,
          }),
        });
        setStatusMessage(
          `Verified ${selectedBiker.fullName ?? selectedBiker.email} with Security Badge ${badgeNo.trim().toUpperCase()}.`,
        );
      } else if (modalMode === 'REJECT') {
        await apiFetch(`/admin/bikers/${selectedBiker.id}/reject`, {
          method: 'POST',
          body: JSON.stringify({ reason: noteOrReason.trim() }),
        });
        setStatusMessage(
          `Rejected application for ${selectedBiker.fullName ?? selectedBiker.email}.`,
        );
      } else if (modalMode === 'SUSPEND') {
        await apiFetch(`/admin/users/${selectedBiker.id}/suspend`, {
          method: 'POST',
          body: JSON.stringify({ reason: noteOrReason.trim() }),
        });
        setStatusMessage(
          `Suspended ${selectedBiker.fullName ?? selectedBiker.email} immediately and severed active dispatch sockets.`,
        );
      }

      closeModal();
      await loadBikers(activeFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete biker action');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell
      title="Bikers & Security Verification"
      subtitle="Inspect signed KYC documents, issue FUD Security badges, reject incomplete files, or suspend riders immediately"
      actions={
        <button
          type="button"
          onClick={() => void loadBikers(activeFilter)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
        >
          <Refresh width={14} height={14} strokeWidth={2} />
          Refresh Roster
        </button>
      }
    >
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

      {/* Filter tabs + search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center bg-surface border border-outline-variant rounded-md p-1 gap-1">
          {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveFilter(tab)}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                activeFilter === tab
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab === 'ALL' ? 'All Bikers' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            width={15}
            height={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search name, plate, badge, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 bg-surface border border-outline-variant rounded-md text-xs focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Biker roster table */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-5 py-3">Rider</th>
                <th className="px-5 py-3">Plate &amp; NIN</th>
                <th className="px-5 py-3">Security Badge</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Documents</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    Loading biker applications...
                  </td>
                </tr>
              ) : filteredBikers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-on-surface-variant">
                    No biker accounts match the current filter.
                  </td>
                </tr>
              ) : (
                filteredBikers.map((biker) => {
                  const prof = biker.profile;
                  const isSuspended = biker.status === 'SUSPENDED';
                  const badgeStyle = isSuspended
                    ? 'bg-danger-container text-on-danger-container'
                    : prof?.verificationStatus === 'VERIFIED'
                      ? 'bg-success-container text-on-success-container'
                      : prof?.verificationStatus === 'REJECTED'
                        ? 'bg-danger-container text-on-danger-container'
                        : 'bg-warning-container text-on-warning-container';

                  const statusLabel = isSuspended
                    ? 'Suspended'
                    : prof?.verificationStatus ?? 'Unsubmitted';

                  return (
                    <tr key={biker.id} className="hover:bg-background/50">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-on-surface">
                          {biker.fullName ?? biker.email}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {biker.phone ?? biker.email} · Joined {formatTimestamp(biker.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-on-surface">
                            {prof?.plateNumber ?? 'Not submitted'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-background border border-outline-variant text-[10px] font-semibold text-on-surface-variant">
                            {prof?.vehicleType === 'TRICYCLE' ? 'Tricycle' : 'Motorcycle'}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-on-surface-variant">
                          NIN: {prof?.ninNumber ?? '—'}
                        </p>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-on-surface">
                        {prof?.securityBadgeNo ?? '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-sm text-xs font-semibold ${badgeStyle}`}>
                          {statusLabel}
                        </span>
                        {prof?.rejectionNote && (
                          <p className="text-xs text-danger mt-1 max-w-xs truncate">
                            {prof.rejectionNote}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {prof && (prof.ninPhotoUrl || prof.papersPhotoUrl || prof.clearancePhotoUrl) ? (
                          <button
                            type="button"
                            onClick={() => openModal(biker, 'DOCS')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-outline-variant rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant"
                          >
                            <Eye width={13} height={13} />
                            Inspect KYC
                          </button>
                        ) : (
                          <span className="text-xs text-muted">No uploads</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {prof && prof.verificationStatus !== 'VERIFIED' && !isSuspended && (
                            <button
                              type="button"
                              onClick={() => openModal(biker, 'VERIFY')}
                              className="px-2.5 py-1 bg-primary text-on-primary rounded-sm text-xs font-semibold hover:bg-primary-dark"
                            >
                              Verify
                            </button>
                          )}
                          {prof && prof.verificationStatus === 'PENDING' && !isSuspended && (
                            <button
                              type="button"
                              onClick={() => openModal(biker, 'REJECT')}
                              className="px-2.5 py-1 border border-outline-variant rounded-sm text-xs font-semibold text-on-surface hover:bg-surface-variant"
                            >
                              Reject
                            </button>
                          )}
                          {!isSuspended && (
                            <button
                              type="button"
                              onClick={() => openModal(biker, 'SUSPEND')}
                              className="px-2.5 py-1 border border-danger/40 rounded-sm text-xs font-semibold text-danger hover:bg-danger-container"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal for Signed Document Lightbox or Verify/Reject/Suspend */}
      {selectedBiker && modalMode && (
        <div
          className="fixed inset-0 z-50 bg-on-background/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-surface border border-outline-variant rounded-md shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-base font-bold text-on-surface">
                  {modalMode === 'DOCS' && 'Signed KYC Documents (Expiring Links)'}
                  {modalMode === 'VERIFY' && 'Verify Biker & Issue FUD Security Badge'}
                  {modalMode === 'REJECT' && 'Reject Biker Application'}
                  {modalMode === 'SUSPEND' && 'Suspend Biker Immediately'}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {selectedBiker.fullName ?? selectedBiker.email} · Plate{' '}
                  {selectedBiker.profile?.plateNumber ?? 'N/A'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close dialog"
                className="p-1.5 rounded-sm text-on-surface-variant hover:bg-surface-variant"
              >
                <Xmark width={16} height={16} />
              </button>
            </div>

            {modalMode === 'DOCS' ? (
              <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 max-h-[75vh] overflow-y-auto">
                {[
                  { label: 'NIN Slip / National ID', url: selectedBiker.profile?.ninPhotoUrl },
                  { label: 'Motorcycle Papers', url: selectedBiker.profile?.papersPhotoUrl },
                  {
                    label: 'Security Clearance Form',
                    url: selectedBiker.profile?.clearancePhotoUrl,
                  },
                ].map((doc) => {
                  const fullUrl = doc.url ? resolveApiUrl(doc.url) : null;
                  return (
                    <div
                      key={doc.label}
                      className="border border-outline-variant rounded-md overflow-hidden flex flex-col"
                    >
                      <div className="px-3 py-2 bg-background border-b border-outline-variant flex items-center justify-between">
                        <span className="text-xs font-semibold text-on-surface">{doc.label}</span>
                        {fullUrl && (
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Open
                          </a>
                        )}
                      </div>
                      <div className="h-44 bg-surface-variant flex items-center justify-center p-2">
                        {fullUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={fullUrl}
                            alt={doc.label}
                            className="max-h-full max-w-full object-contain rounded-sm"
                          />
                        ) : (
                          <span className="text-xs text-muted">Not uploaded</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-outline-variant">
                  {selectedBiker.profile?.verificationStatus !== 'VERIFIED' &&
                    selectedBiker.status !== 'SUSPENDED' && (
                      <button
                        type="button"
                        onClick={() => setModalMode('VERIFY')}
                        className="px-4 py-2 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark"
                      >
                        Proceed to Verify
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleActionSubmit} className="p-5 flex flex-col gap-4">
                {modalMode === 'VERIFY' && (
                  <div>
                    <label
                      htmlFor="badgeNo"
                      className="block text-xs font-semibold text-on-surface mb-1"
                    >
                      FUD Security Badge Number
                    </label>
                    <input
                      id="badgeNo"
                      type="text"
                      required
                      minLength={3}
                      value={badgeNo}
                      onChange={(e) => setBadgeNo(e.target.value.toUpperCase())}
                      placeholder="FUD-SEC-014"
                      className="w-full h-10 px-3 border border-outline-variant rounded-md text-sm font-mono uppercase focus:outline-none focus:border-primary"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="actionNote"
                    className="block text-xs font-semibold text-on-surface mb-1"
                  >
                    {modalMode === 'VERIFY'
                      ? 'Verification Note (optional — logged to audit_logs)'
                      : modalMode === 'REJECT'
                        ? 'Rejection Reason (shown to rider, min 5 chars)'
                        : 'Suspension Reason (revokes tokens & drops biker offline immediately)'}
                  </label>
                  <textarea
                    id="actionNote"
                    rows={3}
                    required={modalMode !== 'VERIFY'}
                    minLength={modalMode === 'VERIFY' ? undefined : 5}
                    value={noteOrReason}
                    onChange={(e) => setNoteOrReason(e.target.value)}
                    placeholder={
                      modalMode === 'VERIFY'
                        ? 'Physical bike & documents confirmed at Gate 1 Security Post.'
                        : modalMode === 'REJECT'
                          ? 'Motorcycle registration paper is blurry; re-upload a clear scan.'
                          : 'Reported reckless riding near Main Library; pending Security review.'
                    }
                    className="w-full p-3 border border-outline-variant rounded-md text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`px-4 py-2 rounded-md text-xs font-semibold disabled:opacity-60 ${
                      modalMode === 'SUSPEND'
                        ? 'bg-danger text-on-danger hover:brightness-95'
                        : 'bg-primary text-on-primary hover:bg-primary-dark'
                    }`}
                  >
                    {submitting
                      ? 'Processing...'
                      : modalMode === 'VERIFY'
                        ? 'Confirm Verification'
                        : modalMode === 'REJECT'
                          ? 'Confirm Rejection'
                          : 'Suspend Immediately'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
