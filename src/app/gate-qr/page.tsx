'use client';

import React, { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AdminShell } from '@/components/AdminShell';
import { apiFetch, API_BASE_URL } from '@/lib/api';

interface QrTagItem {
  id: string;
  code: string;
  qrToken: string;
  status: 'UNASSIGNED' | 'ASSIGNED' | 'REVOKED';
  assignedAt: string | null;
  revokedReason: string | null;
  createdAt: string;
  biker: {
    id: string;
    fullName: string | null;
    phone: string | null;
    email: string;
    status: string;
    plateNumber: string | null;
    securityBadgeNo: string | null;
    ninNumber: string | null;
    verificationStatus: string | null;
  } | null;
}

interface SearchBikerItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  plateNumber: string | null;
  ninNumber: string | null;
  securityBadgeNo: string | null;
  verificationStatus: string;
  ratingAvg: number;
  completedTripsCount: number;
  activeQrTag: { id: string; code: string; assignedAt: string | null } | null;
}

interface ScanVerificationResult {
  clearance: 'CLEARED' | 'BLOCKED_SUSPENDED' | 'UNVERIFIED' | 'UNASSIGNED' | 'REVOKED';
  tag: {
    id: string;
    code: string;
    status: string;
    revokedReason: string | null;
  };
  biker: {
    id: string;
    fullName: string;
    phone: string | null;
    email: string;
    status: string;
    plateNumber: string | null;
    securityBadgeNo: string | null;
    ninNumber: string | null;
    verificationStatus: string;
    ratingAvg: number;
    completedTripsCount: number;
    ninPhotoUrl: string | null;
    papersPhotoUrl: string | null;
    clearancePhotoUrl: string | null;
  } | null;
  lastGateLog: {
    id: string;
    direction: 'ENTRY' | 'EXIT';
    gateName: string;
    scannedAt: string;
    officerName: string;
  } | null;
  suggestedDirection: 'ENTRY' | 'EXIT';
}

interface GateLogItem {
  id: string;
  direction: 'ENTRY' | 'EXIT';
  gateName: string;
  scannedAt: string;
  note: string | null;
  qrCode: string;
  bikerName: string;
  bikerPhone: string | null;
  plateNumber: string | null;
  securityBadgeNo: string | null;
  officerName: string;
}

function QrSvgBox({ value }: { value: string }) {
  const [dataUrl, setDataUrl] = useState<string>('');
  useEffect(() => {
    QRCode.toDataURL(value, { width: 480, margin: 1, errorCorrectionLevel: 'M' })
      .then(setDataUrl)
      .catch(() => {});
  }, [value]);

  if (!dataUrl) {
    return (
      <div className="w-full aspect-square bg-background border border-outline-variant rounded" />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt={value}
      className="w-full aspect-square object-contain block"
    />
  );
}

export default function GateQrPage() {
  const [tab, setTab] = useState<'stickers' | 'link' | 'logs'>('stickers');
  const [tags, setTags] = useState<QrTagItem[]>([]);
  const [tagSummary, setTagSummary] = useState({ total: 0, unassigned: 0, assigned: 0, revoked: 0 });
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [genCount, setGenCount] = useState<number>(10);
  const [generating, setGenerating] = useState(false);

  // Link QR state
  const [bikerSearch, setBikerSearch] = useState('');
  const [bikerResults, setBikerResults] = useState<SearchBikerItem[]>([]);
  const [selectedBiker, setSelectedBiker] = useState<SearchBikerItem | null>(null);
  const [selectedTagId, setSelectedTagId] = useState<string>('');
  const [linking, setLinking] = useState(false);

  // Gate Scanner & Logs state
  const [scanCode, setScanCode] = useState('');
  const [gateName, setGateName] = useState('Main Gate');
  const [scanResult, setScanResult] = useState<ScanVerificationResult | null>(null);
  const [gateLogs, setGateLogs] = useState<GateLogItem[]>([]);
  const [gateSummary, setGateSummary] = useState({
    entriesToday: 0,
    exitsToday: 0,
    currentlyInsideCount: 0,
  });

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTags = useCallback(async () => {
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const res = await apiFetch<{
        summary: { total: number; unassigned: number; assigned: number; revoked: number };
        tags: QrTagItem[];
      }>(`/admin/qr-tags${qs}`);
      setTagSummary(res.summary);
      setTags(res.tags);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load QR stickers');
    }
  }, [statusFilter]);

  const loadGateLogs = useCallback(async () => {
    try {
      const res = await apiFetch<{
        summary: { entriesToday: number; exitsToday: number; currentlyInsideCount: number };
        logs: GateLogItem[];
      }>('/gate/logs?limit=80');
      setGateSummary(res.summary);
      setGateLogs(res.logs);
    } catch {
      // Non-fatal
    }
  }, []);

  const searchBikers = useCallback(async (q: string) => {
    try {
      const res = await apiFetch<SearchBikerItem[]>(
        `/admin/bikers/search?q=${encodeURIComponent(q)}`,
      );
      setBikerResults(res);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadTags();
    void loadGateLogs();
  }, [loadTags, loadGateLogs]);

  useEffect(() => {
    if (tab === 'link') {
      void searchBikers(bikerSearch);
    }
  }, [tab, bikerSearch, searchBikers]);

  async function handleGenerateBatch(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ generatedCount: number }>('/admin/qr-tags/generate', {
        method: 'POST',
        body: JSON.stringify({ count: Number(genCount) }),
      });
      setNotice(`Generated ${res.generatedCount} new FUD BIKE QR stickers ready for printing.`);
      await loadTags();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate QR stickers');
    } finally {
      setGenerating(false);
    }
  }

  async function handleAssignQr() {
    if (!selectedBiker || !selectedTagId) return;
    setLinking(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ code: string }>(`/admin/qr-tags/${selectedTagId}/assign`, {
        method: 'POST',
        body: JSON.stringify({
          bikerUserId: selectedBiker.id,
          replaceExisting: Boolean(selectedBiker.activeQrTag),
        }),
      });
      setNotice(
        `Linked QR sticker ${res.code} to ${selectedBiker.fullName} (${selectedBiker.plateNumber ?? 'No plate'}).`,
      );
      setSelectedTagId('');
      await Promise.all([loadTags(), searchBikers(bikerSearch)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link QR sticker');
    } finally {
      setLinking(false);
    }
  }

  async function handleRevoke(tag: QrTagItem) {
    const reason = window.prompt(`Reason for revoking ${tag.code}?`, 'Lost or damaged sticker');
    if (!reason) return;
    try {
      await apiFetch(`/admin/qr-tags/${tag.id}/revoke`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setNotice(`Revoked QR sticker ${tag.code}.`);
      await loadTags();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke QR sticker');
    }
  }

  async function handleScanVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!scanCode.trim()) return;
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<ScanVerificationResult>('/gate/scan', {
        method: 'POST',
        body: JSON.stringify({ codeOrToken: scanCode.trim() }),
      });
      setScanResult(res);
    } catch (err) {
      setScanResult(null);
      setError(err instanceof Error ? err.message : 'QR code not recognized');
    }
  }

  async function handleRecordDirection(direction: 'ENTRY' | 'EXIT') {
    if (!scanResult) return;
    setError(null);
    try {
      const res = await apiFetch<{ bikerName: string; direction: string; gateName: string }>(
        '/gate/logs',
        {
          method: 'POST',
          body: JSON.stringify({
            codeOrToken: scanResult.tag.code,
            direction,
            gateName,
          }),
        },
      );
      setNotice(`Logged ${res.direction} for ${res.bikerName} at ${res.gateName}.`);
      await loadGateLogs();
      const refreshed = await apiFetch<ScanVerificationResult>('/gate/scan', {
        method: 'POST',
        body: JSON.stringify({ codeOrToken: scanResult.tag.code }),
      });
      setScanResult(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log gate access');
    }
  }

  const unassignedTags = tags.filter((t) => t.status === 'UNASSIGNED');
  const apiOrigin = API_BASE_URL.replace(/\/api\/v1$/, '');

  return (
    <AdminShell
      title="Gate QR & Access Control"
      subtitle="Generate printable bike QR stickers, link them to verified bikers, and log campus gate entries and exits."
      actions={
        tab === 'stickers' ? (
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-sm font-semibold hover:opacity-95"
          >
            Print Sticker Sheet
          </button>
        ) : undefined
      }
    >
      {/* Operational Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 print:hidden">
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs font-medium text-on-surface-variant">Total QR Stickers</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {tagSummary.total}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs font-medium text-on-surface-variant">Unassigned Stock</div>
          <div className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {tagSummary.unassigned}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs font-medium text-on-surface-variant">Linked to Bikes</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {tagSummary.assigned}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs font-medium text-on-surface-variant">Inside Campus Now</div>
          <div className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {gateSummary.currentlyInsideCount}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs font-medium text-on-surface-variant">Entries / Exits Today</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {gateSummary.entriesToday} / {gateSummary.exitsToday}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3 print:hidden">
        {(
          [
            ['stickers', '1. Generate & Print QR Stickers'],
            ['link', '2. Link QR to Verified Biker'],
            ['logs', '3. Gate Verify & Entry/Exit Logs'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setError(null);
              setNotice(null);
            }}
            className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === key
                ? 'bg-primary text-on-primary'
                : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-variant'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="bg-primary-container border border-primary/30 text-on-primary-container rounded-md px-4 py-3 text-sm print:hidden">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-danger-container border border-danger/30 text-on-danger-container rounded-md px-4 py-3 text-sm print:hidden">
          {error}
        </div>
      )}

      {/* TAB 1: GENERATE & PRINT STICKERS */}
      {tab === 'stickers' && (
        <div className="flex flex-col gap-5">
          <form
            onSubmit={handleGenerateBatch}
            className="bg-surface border border-outline-variant rounded-md p-4 flex flex-wrap items-end gap-4 print:hidden"
          >
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Number of QR Stickers to Generate (1–200)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
                className="w-40 px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={generating}
              className="px-4 py-2 rounded-md bg-primary text-on-primary text-sm font-semibold disabled:opacity-60"
            >
              {generating ? 'Generating...' : 'Generate QR Batch'}
            </button>
            <div className="ml-auto flex items-center gap-2">
              <label className="text-xs font-medium text-on-surface-variant">Filter:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
              >
                <option value="">All Stickers</option>
                <option value="UNASSIGNED">Unassigned</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="REVOKED">Revoked</option>
              </select>
            </div>
          </form>

          {/* Printable Sticker Grid — exact 6 stickers (2 cols × 3 rows) per A4 portrait page */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 print:gap-[3mm]">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="bg-surface border border-outline-variant print:border-black/50 rounded-md print:rounded-sm p-2.5 print:p-[2.5mm] print:h-[90mm] flex flex-col items-center justify-between text-center gap-1 print:gap-[1mm] break-inside-avoid"
              >
                <div className="text-[11px] print:text-[10px] font-bold tracking-wider text-primary print:text-black uppercase leading-none">
                  FUD BIKE • OFFICIAL GATE PASS
                </div>
                <div className="w-full max-w-[260px] print:w-[70mm] print:h-[70mm] print:max-w-none flex items-center justify-center">
                  <QrSvgBox value={tag.qrToken} />
                </div>
                <div className="flex flex-col items-center leading-tight">
                  <div className="font-mono text-sm print:text-[12px] font-bold text-on-background print:text-black tracking-wide leading-none">
                    {tag.code}
                  </div>
                  <div className="text-xs print:text-[10px] text-on-surface-variant print:text-black/80 leading-tight mt-0.5">
                    {tag.biker ? (
                      <>
                        <span className="font-semibold text-on-background print:text-black">
                          {tag.biker.fullName ?? tag.biker.email}
                        </span>
                        <span className="print:ml-1.5 print:inline block">
                          {tag.biker.plateNumber ?? 'No plate'}
                        </span>
                      </>
                    ) : (
                      <span className="print:hidden">
                        {tag.status === 'REVOKED' ? 'REVOKED' : 'Unassigned sticker'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-1 print:hidden">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      tag.status === 'ASSIGNED'
                        ? 'bg-primary-container text-on-primary-container'
                        : tag.status === 'REVOKED'
                          ? 'bg-danger-container text-on-danger-container'
                          : 'bg-background border border-outline-variant text-on-surface-variant'
                    }`}
                  >
                    {tag.status}
                  </span>
                  {tag.status !== 'REVOKED' && (
                    <button
                      type="button"
                      onClick={() => void handleRevoke(tag)}
                      className="text-xs font-medium text-danger hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: LINK QR TO VERIFIED BIKER */}
      {tab === 'link' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3">
            <h2 className="text-base font-semibold text-on-background">
              Step 1: Search Biker by Name, Phone, NIN, Badge, or Plate
            </h2>
            <input
              type="text"
              value={bikerSearch}
              onChange={(e) => setBikerSearch(e.target.value)}
              placeholder="Search name, phone, NIN, badge no, or plate number..."
              className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
            />
            <div className="divide-y divide-outline-variant border border-outline-variant rounded-md max-h-[420px] overflow-y-auto">
              {bikerResults.length === 0 ? (
                <div className="p-4 text-sm text-on-surface-variant">No bikers found.</div>
              ) : (
                bikerResults.map((b) => {
                  const selected = selectedBiker?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBiker(b)}
                      className={`w-full text-left p-3 flex items-center justify-between gap-3 hover:bg-background ${
                        selected ? 'bg-primary-container/60' : ''
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-on-background">
                          {b.fullName}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {b.plateNumber ?? 'No plate'} · {b.phone ?? b.email} · NIN:{' '}
                          {b.ninNumber ?? '—'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[11px] font-semibold text-primary">
                          {b.verificationStatus}
                        </span>
                        {b.activeQrTag && (
                          <span className="text-[11px] font-mono text-on-surface-variant">
                            QR: {b.activeQrTag.code}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-4">
            <h2 className="text-base font-semibold text-on-background">
              Step 2: Pick an Unassigned QR Sticker & Link
            </h2>
            {!selectedBiker ? (
              <p className="text-sm text-on-surface-variant">
                Select a biker from the left list to link a physical QR sticker to their motorcycle.
              </p>
            ) : (
              <>
                <div className="bg-background border border-outline-variant rounded-md p-3 text-sm">
                  <div className="font-semibold text-on-background">{selectedBiker.fullName}</div>
                  <div className="text-xs text-on-surface-variant mt-0.5">
                    Plate: {selectedBiker.plateNumber ?? '—'} · Badge:{' '}
                    {selectedBiker.securityBadgeNo ?? '—'} · Phone: {selectedBiker.phone ?? '—'}
                  </div>
                  {selectedBiker.activeQrTag && (
                    <div className="text-xs text-warning mt-1.5 font-medium">
                      Already linked to {selectedBiker.activeQrTag.code}. Linking a new sticker will
                      automatically revoke the old one.
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    Choose Unassigned QR Sticker ({unassignedTags.length} available)
                  </label>
                  <select
                    value={selectedTagId}
                    onChange={(e) => setSelectedTagId(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-outline-variant bg-background text-sm font-mono"
                  >
                    <option value="">— Select QR sticker code —</option>
                    {unassignedTags.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={!selectedTagId || linking}
                  onClick={() => void handleAssignQr()}
                  className="px-4 py-2.5 rounded-md bg-primary text-on-primary text-sm font-semibold disabled:opacity-50"
                >
                  {linking ? 'Linking...' : 'Link QR Sticker to Biker'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GATE VERIFICATION & ENTRY/EXIT LOGS */}
      {tab === 'logs' && (
        <div className="flex flex-col gap-6">
          <form
            onSubmit={handleScanVerify}
            className="bg-surface border border-outline-variant rounded-md p-4 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Scan or Enter Bike QR Code / Token
              </label>
              <input
                type="text"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                placeholder="e.g. FUD-QR-0001-A1B2 or scanned QR token"
                className="w-full px-3 py-2 rounded-md border border-outline-variant bg-background text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Campus Gate
              </label>
              <select
                value={gateName}
                onChange={(e) => setGateName(e.target.value)}
                className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
              >
                <option value="Main Gate">Main Gate</option>
                <option value="Gate 2">Gate 2</option>
                <option value="Gate 3">Gate 3</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-primary text-on-primary text-sm font-semibold"
            >
              Verify QR
            </button>
          </form>

          {scanResult && (
            <div className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span
                    className={`inline-block px-2.5 py-1 rounded text-xs font-bold ${
                      scanResult.clearance === 'CLEARED'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-danger-container text-on-danger-container'
                    }`}
                  >
                    {scanResult.clearance === 'CLEARED'
                      ? 'CLEARED — VERIFIED FUD BIKER'
                      : `HOLD — ${scanResult.clearance.replace('_', ' ')}`}
                  </span>
                  <h3 className="text-lg font-bold text-on-background mt-1">
                    {scanResult.biker?.fullName ?? 'Unassigned Sticker'} ·{' '}
                    <span className="font-mono text-sm">{scanResult.tag.code}</span>
                  </h3>
                </div>
                {scanResult.biker && scanResult.tag.status === 'ASSIGNED' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRecordDirection('ENTRY')}
                      className="px-4 py-2 rounded-md bg-primary text-on-primary text-sm font-semibold"
                    >
                      Log ENTRY
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRecordDirection('EXIT')}
                      className="px-4 py-2 rounded-md bg-accent text-on-accent text-sm font-semibold"
                    >
                      Log EXIT
                    </button>
                  </div>
                )}
              </div>

              {scanResult.biker && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-background border border-outline-variant rounded-md p-3">
                    <div className="text-xs text-on-surface-variant">Bike Plate & Badge</div>
                    <div className="font-semibold mt-0.5">
                      {scanResult.biker.plateNumber ?? '—'} ·{' '}
                      {scanResult.biker.securityBadgeNo ?? 'No badge'}
                    </div>
                  </div>
                  <div className="bg-background border border-outline-variant rounded-md p-3">
                    <div className="text-xs text-on-surface-variant">Phone & NIN</div>
                    <div className="font-semibold mt-0.5">
                      {scanResult.biker.phone ?? '—'} · {scanResult.biker.ninNumber ?? '—'}
                    </div>
                  </div>
                  <div className="bg-background border border-outline-variant rounded-md p-3">
                    <div className="text-xs text-on-surface-variant">Last Gate Log</div>
                    <div className="font-semibold mt-0.5">
                      {scanResult.lastGateLog
                        ? `${scanResult.lastGateLog.direction} at ${scanResult.lastGateLog.gateName} (${new Date(scanResult.lastGateLog.scannedAt).toLocaleTimeString()})`
                        : 'No prior gate record'}
                    </div>
                  </div>
                </div>
              )}

              {scanResult.biker &&
                (scanResult.biker.ninPhotoUrl || scanResult.biker.papersPhotoUrl) && (
                  <div className="flex flex-wrap gap-4">
                    {scanResult.biker.ninPhotoUrl && (
                      <div>
                        <div className="text-xs text-on-surface-variant mb-1">ID / NIN Photo</div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${apiOrigin}${scanResult.biker.ninPhotoUrl}`}
                          alt="Biker ID"
                          className="w-40 h-28 object-cover rounded border border-outline-variant"
                        />
                      </div>
                    )}
                    {scanResult.biker.papersPhotoUrl && (
                      <div>
                        <div className="text-xs text-on-surface-variant mb-1">Bike Papers</div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${apiOrigin}${scanResult.biker.papersPhotoUrl}`}
                          alt="Bike Papers"
                          className="w-40 h-28 object-cover rounded border border-outline-variant"
                        />
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}

          {/* Gate Logs Table */}
          <div className="bg-surface border border-outline-variant rounded-md overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-background border-b border-outline-variant text-xs text-on-surface-variant">
                <tr>
                  <th className="text-left px-4 py-2.5">Time</th>
                  <th className="text-left px-4 py-2.5">Direction</th>
                  <th className="text-left px-4 py-2.5">Gate</th>
                  <th className="text-left px-4 py-2.5">Biker & Plate</th>
                  <th className="text-left px-4 py-2.5">QR Code</th>
                  <th className="text-left px-4 py-2.5">Logged By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {gateLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-on-surface-variant">
                      No gate entry/exit scans recorded yet.
                    </td>
                  </tr>
                ) : (
                  gateLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">
                        {new Date(log.scannedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            log.direction === 'ENTRY'
                              ? 'bg-primary-container text-on-primary-container'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {log.direction}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">{log.gateName}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-on-background">{log.bikerName}</div>
                        <div className="text-xs text-on-surface-variant">
                          {log.plateNumber ?? '—'} · {log.bikerPhone ?? ''}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">{log.qrCode}</td>
                      <td className="px-4 py-2.5 text-xs text-on-surface-variant">
                        {log.officerName}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
