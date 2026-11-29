import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  AUTHORIZED_ADMIN_ROLES,
  backendUrl,
  getSafeAdminErrorMessage,
  isAuthFailureResponse,
} from '../utils/config';
import ConfirmDialog from '../components/ConfirmDialog';

const ROLES = [
  { name: 'Manager', desc: 'Store operations overview, orders, catalog, and coupons' },
  { name: 'Inventory Manager', desc: 'Product catalog creation, editing, availability, and removal' },
  { name: 'Order Manager', desc: 'Order tracking and fulfillment status updates' },
  { name: 'Viewer', desc: 'Read-only operations visibility' },
];

const deduplicateTeamMembers = (rawList, verifiedSessionAdmin) => {
  const byIdentity = new Map();
  const list = Array.isArray(rawList) ? rawList : [];

  list.forEach((member) => {
    if (!member) return;
    const key = (member.email || member._id || '').toLowerCase().trim();
    if (!key) return;
    if (!byIdentity.has(key)) {
      byIdentity.set(key, member);
    }
  });

  if (
    verifiedSessionAdmin &&
    verifiedSessionAdmin.email &&
    AUTHORIZED_ADMIN_ROLES.includes(verifiedSessionAdmin.role)
  ) {
    const selfKey = verifiedSessionAdmin.email.toLowerCase().trim();
    if (!byIdentity.has(selfKey)) {
      byIdentity.set(selfKey, {
        _id: verifiedSessionAdmin._id || (verifiedSessionAdmin.isPrimary ? 'primary-admin' : 'current-admin'),
        name: verifiedSessionAdmin.name || 'Administrator',
        email: verifiedSessionAdmin.email,
        role: verifiedSessionAdmin.role,
        isPrimary: Boolean(verifiedSessionAdmin.isPrimary),
      });
    }
  }

  return Array.from(byIdentity.values());
};

const Team = ({ token, adminProfile }) => {
  const [admins, setAdmins] = useState([]);
  const [currentAdmin, setCurrentAdmin] = useState(adminProfile || null);
  const [loading, setLoading] = useState(true);
  const [teamError, setTeamError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Manager');
  const [submitting, setSubmitting] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (adminProfile) {
      setCurrentAdmin((prev) => prev || adminProfile);
    }
  }, [adminProfile]);

  const fetchAdmins = useCallback(async () => {
    if (!token) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setTeamError('');

    try {
      const response = await axios.get(`${backendUrl}/api/admin/list`, {
        headers: { token },
        timeout: 10000,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (isAuthFailureResponse(response.data)) {
        setTeamError('Your session needs to be refreshed. Please sign in again.');
        return;
      }

      if (response.data?.success && Array.isArray(response.data.admins)) {
        const verifiedMe = response.data.currentAdmin || adminProfile || null;
        if (response.data.currentAdmin) setCurrentAdmin(response.data.currentAdmin);
        setAdmins(deduplicateTeamMembers(response.data.admins, verifiedMe));
      } else {
        setAdmins([]);
        setTeamError('Team directory is temporarily unavailable.');
      }
    } catch (error) {
      if (error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError') return;
      if (import.meta.env.DEV) {
        console.warn('[X·SHOP Team] Fetch failed:', error?.response?.status || error?.message);
      }
      setAdmins([]);
      setTeamError('Unable to load authorized administrators right now.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [token, adminProfile]);

  useEffect(() => {
    fetchAdmins();
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchAdmins]);

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await axios.post(
        `${backendUrl}/api/admin/add`,
        { name, email, password, role },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setName('');
        setEmail('');
        setPassword('');
        setRole('Manager');
        fetchAdmins();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('[X·SHOP Team] Add admin failed:', error?.response?.status || error?.message);
      }
      toast.error(
        getSafeAdminErrorMessage(error, 'Unable to add team member right now. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (id, newRole) => {
    try {
      const response = await axios.post(
        `${backendUrl}/api/admin/update-role`,
        { id, role: newRole },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success(response.data.message);
        fetchAdmins();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('[X·SHOP Team] Role update failed:', error?.response?.status || error?.message);
      }
      toast.error(getSafeAdminErrorMessage(error, 'Unable to update role right now.'));
    }
  };

  const confirmRevokeAdmin = async () => {
    if (!revokeTarget) return;
    const target = revokeTarget;
    setRevokeTarget(null);
    try {
      const response = await axios.post(
        `${backendUrl}/api/admin/remove`,
        { id: target._id },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success(`${target.name} removed from team`);
        fetchAdmins();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('[X·SHOP Team] Remove admin failed:', error?.response?.status || error?.message);
      }
      toast.error(getSafeAdminErrorMessage(error, 'Unable to revoke administrator right now.'));
    }
  };

  const isPrimary = Boolean(currentAdmin?.isPrimary);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Team & Roles</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Manage administrator accounts and role assignments
        </p>
      </div>

      {/* Current Session Profile */}
      <div className="admin-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {currentAdmin?.name || 'Administrator'}
            </h3>
            <span className="px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-medium text-[var(--text-primary)]">
              {currentAdmin?.role || 'Admin'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{currentAdmin?.email}</p>
        </div>
        <div className="text-xs text-[var(--text-secondary)]">
          {isPrimary
            ? 'Root Access: Authorized to add, update, and revoke secondary administrators.'
            : 'Secondary Admin: Role updates and team provisioning restricted to Primary Admin.'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Directory Table */}
        <div className={`${isPrimary ? 'lg:col-span-7' : 'lg:col-span-12'} admin-card overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Authorized Administrators
            </h3>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {loading
                ? 'Checking...'
                : teamError
                ? 'Unable to verify'
                : `${admins.length} member${admins.length === 1 ? '' : 's'}`}
            </span>
          </div>

          {loading ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              Loading team directory...
            </p>
          ) : teamError ? (
            <div className="py-10 px-6 text-center space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">{teamError}</p>
              <button
                type="button"
                onClick={fetchAdmins}
                className="px-3.5 py-1.5 admin-btn-secondary text-xs font-medium cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : admins.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No authorized administrators found for this store.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {admins.map((member) => (
                <div
                  key={member._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-[var(--text-primary)] truncate">
                        {member.name}
                      </p>
                      {member.isPrimary && (
                        <span className="px-1.5 py-0.5 rounded bg-[#14243D] text-white text-[10px] font-medium">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-[var(--text-secondary)] truncate">{member.email}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {member.isPrimary ? (
                      <span className="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-medium">
                        Primary Admin
                      </span>
                    ) : isPrimary ? (
                      <>
                        <select
                          aria-label={`Role for ${member.name}`}
                          value={member.role}
                          onChange={(e) => handleRoleChange(member._id, e.target.value)}
                          className="min-h-[34px] px-2.5 admin-input text-xs cursor-pointer"
                        >
                          {ROLES.map((r) => (
                            <option key={r.name} value={r.name}>{r.name}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setRevokeTarget(member)}
                          className="px-2.5 py-1.5 rounded-[6px] border border-[#B91C1C]/40 dark:border-[#F87171]/40 text-[var(--text-error)] text-[11px] font-medium cursor-pointer"
                        >
                          Revoke
                        </button>
                      </>
                    ) : (
                      <span className="px-2.5 py-1 rounded border border-[var(--border)] text-[11px] font-medium">
                        {member.role}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add New Admin Form (Primary Admin Only) */}
        {isPrimary && (
          <form onSubmit={handleAddAdmin} className="lg:col-span-5 admin-card p-5 space-y-4 text-xs">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Add Team Member</h3>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Provision a secondary administrator account
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="team-name" className="font-medium text-[var(--text-secondary)] block">
                Full Name
              </label>
              <input
                id="team-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full min-h-[40px] px-3 admin-input text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="team-email" className="font-medium text-[var(--text-secondary)] block">
                Email Address
              </label>
              <input
                id="team-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rahul@xshop.com"
                className="w-full min-h-[40px] px-3 admin-input text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="team-pass" className="font-medium text-[var(--text-secondary)] block">
                Temporary Password
              </label>
              <input
                id="team-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full min-h-[40px] px-3 admin-input text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="team-role" className="font-medium text-[var(--text-secondary)] block">
                Role
              </label>
              <select
                id="team-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full min-h-[40px] px-3 admin-input text-sm cursor-pointer"
              >
                {ROLES.map((r) => (
                  <option key={r.name} value={r.name}>{r.name}</option>
                ))}
              </select>
              <p className="text-[11px] text-[var(--text-secondary)] pt-0.5">
                {ROLES.find((r) => r.name === role)?.desc}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[42px] admin-btn-primary text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Provisioning...' : 'Add Administrator'}
            </button>
          </form>
        )}
      </div>

      {/* Business Role Notice */}
      <div className="admin-card p-4 text-xs text-[var(--text-secondary)] leading-relaxed">
        <strong className="text-[var(--text-primary)]">Role permissions:</strong> Team management
        actions—such as inviting administrators, changing roles, and revoking access—are restricted
        to the Primary Admin. Manage store team permissions carefully to protect your store.
      </div>

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        title="Revoke Administrator Access?"
        message={`Remove "${revokeTarget?.name}" (${revokeTarget?.email})? Their admin token will stop working immediately.`}
        confirmLabel="Revoke Access"
        destructive
        onConfirm={confirmRevokeAdmin}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
};

export default Team;
