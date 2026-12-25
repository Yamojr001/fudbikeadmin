'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Download, Refresh, WarningTriangle } from 'iconoir-react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { AdminShell } from '@/components/AdminShell';
import { useRealtime } from '@/components/RealtimeProvider';
import { apiFetch } from '@/lib/api';
import { formatKoboToNaira, formatTimestamp } from '@/lib/format';

interface ShareDetail {
  percent: number;
  perRideKobo: number;
  balanceKobo: number;
}

interface SettlementBatch {
  id: string;
  journalId: string;
  settlementDate: string;
  totalPoolKobo: number;
  schoolShareKobo: number;
  securityShareKobo: number;
  maintenanceShareKobo: number;
  providerShareKobo: number;
  remainderKobo: number;
}

interface FinanceOverviewResponse {
  feeModel: string;
  appFeePerRideKobo: number;
  unsettledPoolKobo: number;
  shares: {
    school: ShareDetail;
    security: ShareDetail;
    maintenance: ShareDetail;
    provider: ShareDetail;
  };
  recentBatches: SettlementBatch[];
  latestReconciliation: {
    id: string;
    accountsChecked: number;
    mismatchesFound: number;
    ranAt: string;
  } | null;
}

export default function FinanceAndSettlementPage() {
  const { user } = useAdminAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [data, setData] = useState<FinanceOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [runningAction, setRunningAction] = useState<'settle' | 'reconcile' | 'csv' | null>(null);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<FinanceOverviewResponse>('/admin/finance/settlement');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load finance overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  useRealtime(['finance', 'trips'], () => {
    void loadFinance();
  });

  async function handleRunSettlement() {
    if (!isSuperAdmin) return;
    setRunningAction('settle');
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiFetch<{ settled: boolean; totalPoolKobo: number }>(
        '/admin/finance/settle-now',
        { method: 'POST' },
      );
      if (res.settled) {
        setStatusMessage(
          `Daily 4-way settlement posted for ${formatKoboToNaira(res.totalPoolKobo)}.`,
        );
      } else {
        setStatusMessage('App Fee Pool is currently ₦0 — no unsettled fees to distribute.');
      }
      await loadFinance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute daily settlement');
    } finally {
      setRunningAction(null);
    }
  }

  async function handleRunReconciliation() {
    if (!isSuperAdmin) return;
    setRunningAction('reconcile');
    setError(null);
    setStatusMessage(null);
    try {
      const res = await apiFetch<{
        accountsChecked: number;
        mismatchesFound: number;
      }>('/admin/finance/reconcile', { method: 'POST' });
      if (res.mismatchesFound === 0) {
        setStatusMessage(
          `Reconciliation verified ${res.accountsChecked} ledger account(s) with 0 kobo discrepancies.`,
        );
      } else {
        setError(
          `ALERT: Reconciliation detected ${res.mismatchesFound} mismatched account(s) across ${res.accountsChecked} accounts!`,
        );
      }
      await loadFinance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run ledger reconciliation');
    } finally {
      setRunningAction(null);
    }
  }

  async function handleExportCsv() {
    setRunningAction('csv');
    setError(null);
    try {
      const csvText = await apiFetch<string>('/admin/finance/export.csv', { rawText: true });
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `fud-bike-settlements-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export settlement CSV');
    } finally {
      setRunningAction(null);
    }
  }

  const shareCards = data
    ? [
        {
          title: 'School Share',
          percent: data.shares.school.percent,
          perRideKobo: data.shares.school.perRideKobo,
          balanceKobo: data.shares.school.balanceKobo,
        },
        {
          title: 'Security Share',
          percent: data.shares.security.percent,
          perRideKobo: data.shares.security.perRideKobo,
          balanceKobo: data.shares.security.balanceKobo,
        },
        {
          title: 'Maintenance Share',
          percent: data.shares.maintenance.percent,
          perRideKobo: data.shares.maintenance.perRideKobo,
          balanceKobo: data.shares.maintenance.balanceKobo,
        },
        {
          title: 'Service Provider',
          percent: data.shares.provider.percent,
          perRideKobo: data.shares.provider.perRideKobo,
          balanceKobo: data.shares.provider.balanceKobo,
        },
      ]
    : [];

  const recon = data?.latestReconciliation;
  const reconHealthy = recon ? recon.mismatchesFound === 0 : true;

  return (
    <AdminShell
      title="Finance & 4-Way Revenue Split"
      subtitle="Double-entry integer-kobo ledger for the biker-charged ₦10 app fee (35% / 15% / 15% / 35%)"
      actions={
        <>
          <button
            type="button"
            disabled={runningAction !== null}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant disabled:opacity-60"
          >
            <Download width={14} height={14} strokeWidth={2} />
            {runningAction === 'csv' ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={() => void loadFinance()}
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

      {statusMessage && (
        <div className="bg-success-container text-on-success-container border border-success/40 rounded-md px-4 py-3 text-sm font-medium">
          {statusMessage}
        </div>
      )}

      {/* 4-Way ₦10 Split KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-surface border border-outline-variant rounded-md p-5 h-28 animate-pulse"
              />
            ))
          : shareCards.map((card) => (
              <div
                key={card.title}
                className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {card.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-surface-variant text-primary text-xs font-bold tabular-nums">
                    {card.percent}%
                  </span>
                </div>
                <p className="font-metric text-2xl font-bold text-on-surface tabular-nums">
                  {formatKoboToNaira(card.balanceKobo)}
                </p>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {formatKoboToNaira(card.perRideKobo)} per completed ride
                </p>
              </div>
            ))}
      </section>

      {/* Pool & Reconciliation Operational Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                Unsettled App Fee Pool (SYSTEM:APP_FEE_POOL)
              </p>
              <p className="font-metric text-3xl font-bold text-primary tabular-nums mt-1">
                {loading ? '—' : formatKoboToNaira(data?.unsettledPoolKobo ?? 0)}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Scheduled job empties this pool daily at 00:05 into the 4 share accounts. Any odd
                remainder kobo is assigned deterministically to Maintenance so debits always equal
                credits.
              </p>
            </div>
          </div>

          {isSuperAdmin && (
            <div className="flex items-center gap-3 pt-2 border-t border-outline-variant">
              <button
                type="button"
                disabled={runningAction !== null || (data?.unsettledPoolKobo ?? 0) <= 0}
                onClick={() => void handleRunSettlement()}
                className="px-4 py-2 bg-primary text-on-primary rounded-md text-xs font-semibold hover:bg-primary-dark disabled:opacity-45"
              >
                {runningAction === 'settle' ? 'Settling Pool...' : 'Run Daily Settlement Now'}
              </button>
              <span className="text-xs text-on-surface-variant">
                Logs `DAILY_SETTLEMENT_EXECUTED` to audit trail
              </span>
            </div>
          )}
        </div>

        <div className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                Double-Entry Ledger Integrity Check
              </p>
              <div className="flex items-center gap-2 mt-2">
                {reconHealthy ? (
                  <CheckCircle width={20} height={20} className="text-success shrink-0" />
                ) : (
                  <WarningTriangle width={20} height={20} className="text-danger shrink-0" />
                )}
                <p className="text-base font-bold text-on-surface">
                  {recon
                    ? recon.mismatchesFound === 0
                      ? `${recon.accountsChecked} accounts balanced (0 mismatches)`
                      : `${recon.mismatchesFound} mismatch(es) detected`
                    : 'No reconciliation run recorded yet'}
                </p>
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {recon
                  ? `Last checked ${formatTimestamp(recon.ranAt)}. Compares every cached wallet balance against SUM(credit_kobo - debit_kobo).`
                  : 'Nightly job runs automatically at 00:30 to verify every account balance against immutable ledger entries.'}
              </p>
            </div>
          </div>

          {isSuperAdmin && (
            <div className="flex items-center gap-3 pt-2 border-t border-outline-variant">
              <button
                type="button"
                disabled={runningAction !== null}
                onClick={() => void handleRunReconciliation()}
                className="px-4 py-2 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface hover:bg-surface-variant disabled:opacity-50"
              >
                {runningAction === 'reconcile' ? 'Verifying Ledger...' : 'Run Reconciliation Now'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Settlement Batch History Table */}
      <section className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant flex items-center justify-between">
          <h2 className="font-headline text-sm font-bold text-on-surface">
            Daily Settlement History ({data?.recentBatches.length ?? 0})
          </h2>
          <span className="text-xs text-on-surface-variant">
            All amounts stored and settled in exact integer kobo
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-background/60 text-xs font-semibold text-on-surface-variant text-left">
                <th className="px-4 py-3">Settlement Date</th>
                <th className="px-4 py-3 text-right">Total Pool</th>
                <th className="px-4 py-3 text-right">School (35%)</th>
                <th className="px-4 py-3 text-right">Security (15%)</th>
                <th className="px-4 py-3 text-right">Maint. (15%)</th>
                <th className="px-4 py-3 text-right">Provider (35%)</th>
                <th className="px-4 py-3 text-right">Rem. (kobo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {(data?.recentBatches ?? []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-on-surface-variant">
                    No settlement batches posted yet. Batches appear after the daily 00:05 job or a
                    manual Super Admin settlement.
                  </td>
                </tr>
              ) : (
                (data?.recentBatches ?? []).map((batch) => (
                  <tr key={batch.id} className="hover:bg-background/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-on-surface">
                        {formatTimestamp(batch.settlementDate)}
                      </p>
                      <p className="font-mono text-xs text-muted">{batch.id.slice(0, 12)}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-on-surface">
                      {formatKoboToNaira(batch.totalPoolKobo)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-primary font-medium">
                      {formatKoboToNaira(batch.schoolShareKobo)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatKoboToNaira(batch.securityShareKobo)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatKoboToNaira(batch.maintenanceShareKobo)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatKoboToNaira(batch.providerShareKobo)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-on-surface-variant">
                      {batch.remainderKobo}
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
