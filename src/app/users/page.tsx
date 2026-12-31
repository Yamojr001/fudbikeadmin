'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { useRealtime } from '@/components/RealtimeProvider';
import { apiFetch } from '@/lib/api';

interface UserRow {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: 'STUDENT' | 'BIKER' | 'GATE_SECURITY' | 'SECURITY' | 'SUPER_ADMIN';
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';
  hasPin: boolean;
  createdAt: string;
  faculty: string | null;
  plateNumber: string | null;
  verificationStatus: string | null;
  ratingAvg: number | null;
  completedTripsCount: number;
  walletBalanceKobo: number | null;
}

interface UsersResponse {
  totals: {
    totalUsers: number;
    studentsCount: number;
    bikersCount: number;
    gateSecurityCount: number;
    staffCount: number;
    activeUsers: number;
    suspendedUsers: number;
  };
  users: UserRow[];
}

export default function UsersManagementPage() {
  const { user: currentAdmin, refreshUser } = useAdminAuth();
  const [data, setData] = useState<UsersResponse | null>(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Invite Security / Gate Security form
  const [inviteRole, setInviteRole] = useState<'GATE_SECURITY' | 'SECURITY'>('GATE_SECURITY');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviting, setInviting] = useState(false);

  // Change own Admin email form
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [updatingEmail, setUpdatingEmail] = useState(false);

  // Manual wallet credit modal (Super Admin)
  const [creditTarget, setCreditTarget] = useState<UserRow | null>(null);
  const [creditAmountNaira, setCreditAmountNaira] = useState('500');
  const [creditNote, setCreditNote] = useState('Test wallet credit by Super Admin');
  const [crediting, setCrediting] = useState(false);
  const [creditModalError, setCreditModalError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch<UsersResponse>(`/admin/users?${params.toString()}`);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useRealtime(['users', 'bikers', 'finance', 'overview'], () => {
    void loadUsers();
  });

  function openCreditModal(user: UserRow) {
    setCreditTarget(user);
    setCreditAmountNaira('500');
    setCreditNote('Test wallet credit by Super Admin');
    setCreditModalError(null);
  }

  async function handleSubmitCredit(e: React.FormEvent) {
    e.preventDefault();
    if (!creditTarget) return;
    const amount = Number.parseFloat(creditAmountNaira);
    if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
      setCreditModalError('Enter a valid amount between ₦10 and ₦100,000.');
      return;
    }
    setCrediting(true);
    setCreditModalError(null);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{
        email: string;
        creditedKobo: number;
        newBalanceKobo: number;
      }>(`/admin/users/${creditTarget.id}/wallet-credit`, {
        method: 'POST',
        body: JSON.stringify({
          amountNaira: amount,
          ...(creditNote.trim() ? { note: creditNote.trim() } : {}),
        }),
      });
      setCreditTarget(null);
      setNotice(
        `Credited ₦${(res.creditedKobo / 100).toLocaleString()} to ${res.email}. New balance: ₦${(res.newBalanceKobo / 100).toLocaleString()}.`,
      );
      await loadUsers();
    } catch (err) {
      setCreditModalError(err instanceof Error ? err.message : 'Could not credit wallet');
    } finally {
      setCrediting(false);
    }
  }

  async function handleInviteGateOfficer(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch('/admin/users/security-staff', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
          ...(inviteName.trim() ? { fullName: inviteName.trim() } : {}),
          ...(invitePhone.trim() ? { phone: invitePhone.trim() } : {}),
        }),
      });
      setNotice(
        inviteRole === 'SECURITY'
          ? `Authorized ${inviteEmail.trim()} as Security Division Admin. They can now log into the Security Web Portal via Email OTP.`
          : `Authorized ${inviteEmail.trim()} for the Gate Security app. They can now log in via Email OTP.`,
      );
      setInviteEmail('');
      setInviteName('');
      setInvitePhone('');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not authorize security account');
    } finally {
      setInviting(false);
    }
  }

  async function handleChangeAdminEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    setUpdatingEmail(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<{ email: string }>('/admin/account/email', {
        method: 'PATCH',
        body: JSON.stringify({ newEmail: newAdminEmail.trim() }),
      });
      setNewAdminEmail('');
      await Promise.all([refreshUser(), loadUsers()]);
      setNotice(
        `Your admin login email has been updated to ${updated.email}. Use this email for future OTP sign-ins.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your email');
    } finally {
      setUpdatingEmail(false);
    }
  }

  async function handleToggleStatus(user: UserRow) {
    const nextStatus = user.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          reason: `Updated from Users Management console to ${nextStatus}`,
        }),
      });
      setNotice(`Updated ${user.email} to ${nextStatus}.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user status');
    }
  }

  const t = data?.totals;

  return (
    <AdminShell
      title="Users Management"
      subtitle="View total platform users across Students, Bikers, Gate Security, and Staff, and authorize Gate Security officers."
    >
      {/* Total Users Breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Total Users</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {t?.totalUsers ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Students</div>
          <div className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {t?.studentsCount ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Bikers</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {t?.bikersCount ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Gate Security</div>
          <div className="text-2xl font-bold text-primary mt-1 tabular-nums">
            {t?.gateSecurityCount ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Admin / Security</div>
          <div className="text-2xl font-bold text-on-background mt-1 tabular-nums">
            {t?.staffCount ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-outline-variant rounded-md p-4">
          <div className="text-xs text-on-surface-variant">Suspended</div>
          <div className="text-2xl font-bold text-danger mt-1 tabular-nums">
            {t?.suspendedUsers ?? 0}
          </div>
        </div>
      </div>

      {notice && (
        <div className="bg-primary-container border border-primary/30 text-on-primary-container rounded-md px-4 py-3 text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-danger-container border border-danger/30 text-on-danger-container rounded-md px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Authorize Security & Gate Staff (Invite-Only) */}
      <form
        onSubmit={handleInviteGateOfficer}
        className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3"
      >
        <div>
          <h2 className="text-sm font-semibold text-on-background">
            Authorize Security &amp; Gate Officers (Invite-Only)
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Add a Gate Security Officer (Gate Scanner App) or Security Division Admin (Web Portal).
            They log in using Email OTP without public self-registration.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as 'GATE_SECURITY' | 'SECURITY')}
            className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
          >
            <option value="GATE_SECURITY">Gate Security (Mobile App)</option>
            {currentAdmin?.role === 'SUPER_ADMIN' && (
              <option value="SECURITY">Security Division (Web Portal)</option>
            )}
          </select>
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="officer@fud.edu.ng"
            className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
          />
          <input
            type="text"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Full Name (optional)"
            className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
          />
          <input
            type="text"
            value={invitePhone}
            onChange={(e) => setInvitePhone(e.target.value)}
            placeholder="Phone (optional)"
            className="px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
          />
          <button
            type="submit"
            disabled={inviting}
            className="px-4 py-2 rounded-md bg-primary text-on-primary text-sm font-semibold disabled:opacity-60"
          >
            {inviting
              ? 'Authorizing...'
              : inviteRole === 'SECURITY'
                ? '+ Add Security Admin'
                : '+ Add Gate Officer'}
          </button>
        </div>
      </form>

      {/* Change Own Admin Email */}
      <form
        onSubmit={handleChangeAdminEmail}
        className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3"
      >
        <div>
          <h2 className="text-sm font-semibold text-on-background">Change My Admin Email</h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Current login email:{' '}
            <span className="font-mono font-semibold text-on-background">
              {currentAdmin?.email ?? '—'}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="Enter new admin email address..."
            className="flex-1 min-w-[260px] px-3 py-2 rounded-md border border-outline-variant bg-background text-sm"
          />
          <button
            type="submit"
            disabled={updatingEmail}
            className="px-4 py-2 rounded-md border border-primary bg-primary/10 text-primary text-sm font-semibold hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-60"
          >
            {updatingEmail ? 'Updating...' : 'Update My Email'}
          </button>
        </div>
      </form>

      {/* Filters + Directory Table */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone, or bike plate..."
          className="flex-1 min-w-[240px] px-3 py-2 rounded-md border border-outline-variant bg-surface text-sm"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-md border border-outline-variant bg-surface text-sm"
        >
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="BIKER">Bikers</option>
          <option value="GATE_SECURITY">Gate Security</option>
          <option value="SECURITY">Security Division</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-md border border-outline-variant bg-surface text-sm"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="PENDING">Pending</option>
        </select>
      </div>

      <div className="bg-surface border border-outline-variant rounded-md overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-background border-b border-outline-variant text-xs text-on-surface-variant">
            <tr>
              <th className="text-left px-4 py-2.5">User</th>
              <th className="text-left px-4 py-2.5">Role</th>
              <th className="text-left px-4 py-2.5">Details</th>
              <th className="text-right px-4 py-2.5">Wallet</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-left px-4 py-2.5">Joined</th>
              <th className="text-right px-4 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {(data?.users ?? []).map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2.5">
                  <div className="font-medium text-on-background">{u.fullName ?? '—'}</div>
                  <div className="text-xs text-on-surface-variant">
                    {u.email}
                    {u.phone ? ` · ${u.phone}` : ''}
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <span className="px-2 py-0.5 rounded bg-background border border-outline-variant text-xs font-medium">
                    {u.role.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-xs text-on-surface-variant">
                  {u.role === 'BIKER'
                    ? `${u.plateNumber ?? 'No plate'} · ${u.verificationStatus ?? '—'} · ★${u.ratingAvg?.toFixed(1) ?? '5.0'}`
                    : u.role === 'STUDENT'
                      ? `${u.faculty ?? 'FUD'} · ${u.verificationStatus ?? '—'}`
                      : u.hasPin
                        ? 'PIN configured'
                        : 'Awaiting first PIN setup'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-on-background whitespace-nowrap">
                  {u.walletBalanceKobo !== null
                    ? `₦${(u.walletBalanceKobo / 100).toLocaleString()}`
                    : '—'}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      u.status === 'ACTIVE'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-danger-container text-on-danger-container'
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-xs text-on-surface-variant whitespace-nowrap">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-3">
                    {currentAdmin?.role === 'SUPER_ADMIN' &&
                      (u.role === 'STUDENT' || u.role === 'BIKER') && (
                        <button
                          type="button"
                          onClick={() => openCreditModal(u)}
                          className="px-2.5 py-1 rounded bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors"
                        >
                          + Add Credit
                        </button>
                      )}
                    {u.role !== 'SUPER_ADMIN' && (
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(u)}
                        className={`text-xs font-semibold hover:underline ${
                          u.status === 'SUSPENDED' ? 'text-primary' : 'text-danger'
                        }`}
                      >
                        {u.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Wallet Credit Modal (Super Admin) */}
      {creditTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="credit-wallet-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-4 shadow-lg">
            <div>
              <h2
                id="credit-wallet-modal-title"
                className="font-headline text-base font-bold text-on-background"
              >
                Add Wallet Credit
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                {creditTarget.fullName ?? creditTarget.email} ({creditTarget.role}) · Current
                balance:{' '}
                <span className="font-mono font-semibold text-on-background">
                  ₦{((creditTarget.walletBalanceKobo ?? 0) / 100).toLocaleString()}
                </span>
              </p>
            </div>

            {creditModalError && (
              <div className="p-3 rounded-md bg-danger-container border border-danger text-xs font-medium text-on-danger-container">
                {creditModalError}
              </div>
            )}

            <form onSubmit={handleSubmitCredit} className="flex flex-col gap-4">
              <div>
                <span className="block text-xs font-semibold text-on-surface mb-2">
                  Quick Amount (₦)
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {['100', '200', '500', '1000', '2000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCreditAmountNaira(preset)}
                      className={`h-9 rounded-md text-xs font-semibold tabular-nums border transition-colors ${
                        creditAmountNaira === preset
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-background text-on-surface border-outline-variant hover:border-primary'
                      }`}
                    >
                      ₦{Number(preset).toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Custom Amount (₦)</span>
                <input
                  type="number"
                  min={10}
                  max={100000}
                  step={10}
                  required
                  value={creditAmountNaira}
                  onChange={(e) => setCreditAmountNaira(e.target.value)}
                  className="w-full h-10 px-3 bg-background border border-outline-variant rounded-md text-sm font-semibold tabular-nums text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Reason / Note</span>
                <input
                  type="text"
                  maxLength={200}
                  value={creditNote}
                  onChange={(e) => setCreditNote(e.target.value)}
                  placeholder="e.g. Test wallet credit"
                  className="w-full h-10 px-3 bg-background border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={crediting}
                  onClick={() => setCreditTarget(null)}
                  className="h-10 px-4 rounded-md border border-outline-variant text-xs font-semibold text-on-surface hover:bg-background"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={crediting}
                  className="h-10 px-4 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-dark disabled:opacity-50"
                >
                  {crediting
                    ? 'Crediting...'
                    : `Credit ₦${Number(creditAmountNaira || 0).toLocaleString()}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
