'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, Refresh, Search } from 'iconoir-react';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import { apiFetch } from '@/lib/api';
import { formatTimestamp } from '@/lib/format';

interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  action: string;
  tripId: string | null;
  incidentId: string | null;
  targetUserId: string | null;
  reason: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export default function AuditLogPage() {
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<AuditLogEntry[]>('/admin/audit-logs?limit=200');
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit log');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useRealtime(['bikers', 'incidents', 'trips', 'places'], () => {
    void loadLogs();
  });

  const actionTypes = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.action))).sort();
    return ['ALL', ...unique];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (actionFilter !== 'ALL' && row.action !== actionFilter) return false;
      if (!q) return true;
      return (
        row.action.toLowerCase().includes(q) ||
        (row.reason?.toLowerCase().includes(q) ?? false) ||
        (row.actorUserId?.toLowerCase().includes(q) ?? false) ||
        (row.tripId?.toLowerCase().includes(q) ?? false) ||
        (row.incidentId?.toLowerCase().includes(q) ?? false) ||
        (row.targetUserId?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, searchQuery, actionFilter]);

  return (
    <AdminShell
      title="Immutable Security & Operations Audit Log"
      subtitle="Append-only record of biker verifications, suspensions, fare edits, settlements, and break-glass trip inspections"
      actions={
        <button
          type="button"
          onClick={() => void loadLogs()}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant"
        >
          <Refresh width={14} height={14} strokeWidth={2} />
          Refresh Log
        </button>
      }
    >
      <div className="bg-surface-variant border border-outline-variant rounded-md px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-on-surface">
        <Lock width={15} height={15} className="text-primary shrink-0" aria-hidden="true" />
        <span>
          Append-only enforcement active: MySQL triggers block all <code className="font-mono">UPDATE</code>{' '}
          and <code className="font-mono">DELETE</code> operations on{' '}
          <code className="font-mono">audit_logs</code>, and the runtime database account has no
          modification privileges.
        </span>
      </div>

      {error && (
        <div className="bg-danger-container text-on-danger-container border border-danger/30 rounded-md px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Search & Action filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search
            width={15}
            height={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search action, reason, trip ID, actor ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 bg-surface border border-outline-variant rounded-md text-xs focus:outline-none focus:border-primary"
          />
        </div>

        <select
          aria-label="Filter by audit action"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-9 px-3 bg-surface border border-outline-variant rounded-md text-xs font-medium focus:outline-none focus:border-primary"
        >
          {actionTypes.map((act) => (
            <option key={act} value={act}>
              {act === 'ALL' ? 'All Actions' : act}
            </option>
          ))}
        </select>
      </div>

      {/* Audit table */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Reason / Event Context</th>
                <th className="px-4 py-3">Actor / References</th>
                <th className="px-4 py-3 text-right">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-on-surface-variant">
                    Loading audit log...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-on-surface-variant">
                    No audit log entries match your filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isSensitive =
                    row.action.includes('BREAK_GLASS') ||
                    row.action.includes('SUSPEND') ||
                    row.action.includes('SOS') ||
                    row.action.includes('MISMATCH');

                  return (
                    <tr key={row.id} className="hover:bg-background/50">
                      <td className="px-4 py-3 text-xs tabular-nums text-on-surface-variant whitespace-nowrap">
                        {formatTimestamp(row.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-sm font-mono text-xs font-semibold ${
                            isSensitive
                              ? 'bg-danger-container text-on-danger-container'
                              : 'bg-surface-variant text-on-surface'
                          }`}
                        >
                          {row.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-on-surface max-w-md">
                        {row.reason ?? '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">
                        <div className="flex flex-col gap-0.5">
                          {row.actorUserId && <span>actor: {row.actorUserId.slice(0, 10)}</span>}
                          {row.tripId && <span>trip: {row.tripId.slice(0, 10)}</span>}
                          {row.incidentId && <span>incident: {row.incidentId.slice(0, 10)}</span>}
                          {row.targetUserId && <span>target: {row.targetUserId.slice(0, 10)}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted whitespace-nowrap">
                        {row.ipAddress ?? '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
