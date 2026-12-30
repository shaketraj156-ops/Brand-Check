import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Shield,
  Clock,
  BookOpen,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { LoadingRegion, Skeleton, StatValue } from '../components/Skeleton';
import { ErrorState } from '../components/StatePanel';

export default function AdminDashboard() {
  const { user, currentWorkspace } = useAuth();
  // null until the first successful load, so a failed load never reads as zero.
  const [members, setMembers] = useState(null);
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/workspaces/members');
      const membersList =
        res.data?.data?.members || (Array.isArray(res.data) ? res.data : []);
      setMembers(membersList);

      // Fetch pending invitations
      try {
        const invRes = await api.get('/invitations');
        const invData = invRes.data?.data || invRes.data;
        if (Array.isArray(invData)) {
          setPendingInvitations(invData);
        } else if (res.data?.data?.pendingInvitations) {
          setPendingInvitations(res.data.data.pendingInvitations);
        }
      } catch (_e) {
        if (res.data?.data?.pendingInvitations) {
          setPendingInvitations(res.data.data.pendingInvitations);
        }
      }
    } catch (err) {
      console.error('Failed to load workspace members:', err);
      setMembers(null);
      setError(err.response?.data?.error?.message || 'Failed to load workspace members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [currentWorkspace]);

  const handleRoleChange = async (memberId, newRole) => {
    try {
      setUpdatingId(memberId);
      await api.patch(`/workspaces/members/${memberId}/role`, {
        role: newRole,
      });
      toast.success(`Role updated to ${newRole}`);
      await fetchMembers();
    } catch (error) {
      const msg =
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        'Failed to update member role';
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Workspace & User Header */}
      <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-lime/40 bg-brand-obsidian px-3 py-1 text-xs font-bold text-brand-lime">
                <Shield size={13} />
                ADMIN
              </span>
              <span className="text-xs font-medium text-brand-muted">
                Workspace:{' '}
                <strong className="text-brand-obsidian">
                  {currentWorkspace?.name}
                </strong>
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-brand-obsidian sm:text-3xl">
              Welcome back, {user?.name}!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your workspace members, permissions, and brand standards.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NavLink
              to="/invite"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-lime px-4 py-2.5 text-sm font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-limeHover active:scale-[0.98]"
            >
              <UserPlus size={16} />
              Invite Member
            </NavLink>
            <button
              onClick={fetchMembers}
              disabled={loading}
              title="Refresh members"
              aria-label="Refresh members"
              className="rounded-xl border border-brand-line p-2.5 text-brand-obsidian transition hover:bg-brand-sageLight"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Workspace Quick Stats */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-brand-line bg-brand-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Active Members</p>
            <div className="mt-1.5 text-2xl font-extrabold text-brand-obsidian">
              <StatValue loading={loading && !members} value={members?.length} />
            </div>
          </div>
          <div className="rounded-2xl border border-brand-line bg-brand-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
              Pending Invitations
            </p>
            <div className="mt-1.5 text-2xl font-extrabold text-brand-obsidian">
              <StatValue
                loading={loading && !members}
                value={members ? pendingInvitations.length : null}
              />
            </div>
          </div>
          <div className="col-span-2 rounded-2xl border border-brand-line bg-brand-paper p-4 sm:col-span-1">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Your Permission</p>
            <p className="mt-1.5 text-2xl font-extrabold text-brand-obsidian">
              Full Access
            </p>
          </div>
        </div>
      </div>

      {/* Workspace Members & Invitations Section */}
      <div className="space-y-6 rounded-3xl border border-brand-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-obsidian text-brand-lime">
              <Users size={18} />
            </span>
            <h2 className="text-lg font-bold text-brand-obsidian">
              Workspace Members
            </h2>
          </div>
          {members && (
            <span className="text-xs font-semibold text-brand-muted">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
          )}
        </div>

        {error ? (
          <ErrorState title="Members could not be loaded" message={error} onRetry={fetchMembers} />
        ) : !members ? (
          <LoadingRegion label="Loading workspace members" className="space-y-4">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </LoadingRegion>
        ) : (
          <div
            className="overflow-x-auto"
            role="region"
            aria-label="Workspace members"
            tabIndex={0}
          >
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="border-b border-slate-200 bg-brand-paper text-xs font-bold uppercase tracking-wider text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-brand-paper">
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-obsidian text-xs font-bold text-brand-lime">
                          {m.user?.name?.slice(0, 2).toUpperCase() || 'U'}
                        </span>
                        <span className="font-semibold text-brand-obsidian">{m.user?.name}</span>
                        {m.user?.id === user?.id && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {m.user?.email}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          m.role === 'ADMIN'
                            ? 'border border-brand-lime/40 bg-brand-obsidian text-brand-lime'
                            : m.role === 'REVIEWER'
                            ? 'border border-brand-coral/30 bg-brand-coralWash text-brand-coralInk'
                            : 'border border-brand-sage bg-brand-sageLight text-brand-forest'
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-brand-muted">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {m.user?.id !== user?.id ? (
                        <select
                          value={m.role}
                          aria-label={`Role for ${m.user?.name || 'member'}`}
                          disabled={updatingId === m.id}
                          onChange={(e) =>
                            handleRoleChange(m.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none hover:border-brand-obsidian focus:border-brand-obsidian"
                        >
                          <option value="CREATOR">Creator</option>
                          <option value="REVIEWER">Reviewer</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      ) : (
                        <span className="text-xs font-bold text-brand-muted">Owner</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pending Invitations Table */}
        {members && pendingInvitations.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Clock size={16} className="text-amber-700" />
              Pending Invitations ({pendingInvitations.length})
            </h3>
            <div
              className="overflow-x-auto"
              role="region"
              aria-label="Pending invitations"
              tabIndex={0}
            >
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-brand-paper uppercase tracking-wider text-brand-muted">
                  <tr>
                    <th className="px-4 py-2.5">Invited Email</th>
                    <th className="px-4 py-2.5">Assigned Role</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Expires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingInvitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">
                        {inv.email}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            inv.role === 'ADMIN'
                              ? 'border border-brand-lime/40 bg-brand-obsidian text-brand-lime'
                              : inv.role === 'REVIEWER'
                              ? 'border border-brand-coral/30 bg-brand-coralWash text-brand-coralInk'
                              : 'border border-brand-sage bg-brand-sageLight text-brand-forest'
                          }`}
                        >
                          {inv.role}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                          PENDING
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-brand-muted">
                        {new Date(inv.expiresAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Workspace Modules & Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-brand-obsidian">
          Workspace Modules &amp; Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <NavLink
            to="/knowledge-base"
            className="group rounded-3xl border border-brand-sage bg-white p-6 shadow-sm transition hover:border-brand-obsidian hover:shadow-md"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-obsidian text-brand-lime shadow-sm">
                <BookOpen size={20} />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Live &amp; Ready
              </span>
            </div>
            <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2.5 py-0.5 text-[11px] font-bold text-brand-forest">
              Brand Knowledge Base
            </span>
            <h3 className="mt-2.5 font-bold text-brand-obsidian group-hover:underline decoration-brand-lime decoration-2 transition">
              Brand Documents &amp; Guidelines &rarr;
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Upload PDF and Word style guides, approved product claims, and voice
              guidelines. Review, edit, and approve AI-extracted brand rules for your workspace.
            </p>
          </NavLink>

          <NavLink
            to="/analytics"
            className="group rounded-3xl border border-brand-sage bg-white p-6 shadow-sm transition hover:border-brand-obsidian hover:shadow-md"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-obsidian text-brand-lime shadow-sm">
                <TrendingUp size={20} />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Live &amp; Ready
              </span>
            </div>
            <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2.5 py-0.5 text-[11px] font-bold text-brand-forest">
              Insights &amp; Analytics
            </span>
            <h3 className="mt-2.5 font-bold text-brand-obsidian group-hover:underline decoration-brand-lime decoration-2 transition">
              Audit Logs &amp; Team Metrics &rarr;
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Track content approvals, reviewer turnaround times, compliance health scores, and adherence
              trends across your team.
            </p>
          </NavLink>
        </div>
      </div>
    </div>
  );
}
