import { NavLink } from 'react-router-dom';
import { CheckSquare, ShieldCheck, CheckCircle2, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceDrafts } from '../lib/useWorkspaceDrafts';
import DraftPreviewList from '../components/DraftPreviewList';
import { SkeletonCards, StatValue } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/StatePanel';

export default function ReviewerDashboard() {
  const { user, currentWorkspace } = useAuth();
  const { drafts, loading, error, reload, countByStatus } = useWorkspaceDrafts();
  const queue = (drafts || []).filter((d) => d.status === 'IN_REVIEW');

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-coral/30 bg-brand-coralWash px-3 py-1 text-xs font-bold text-brand-coralInk">
                <CheckSquare size={13} />
                REVIEWER
              </span>
              <span className="text-xs font-medium text-brand-muted">
                Workspace: <strong className="text-brand-obsidian">{currentWorkspace?.name}</strong>
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-brand-obsidian sm:text-3xl">
              Welcome back, {user?.name}!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review submitted content drafts, verify brand findings, and make approval decisions.
            </p>
          </div>

          <NavLink
            to="/knowledge-base"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-obsidian px-4 py-2.5 text-xs font-bold text-brand-lime shadow-sm transition hover:bg-brand-obsidianHover"
          >
            <BookOpen size={16} />
            <span>Consult Brand Guidelines</span>
          </NavLink>
        </div>

        {/* Quick Stats */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-brand-line bg-brand-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Pending Review</p>
            <div className="mt-1.5 text-2xl font-extrabold text-brand-obsidian">
              <StatValue loading={loading} value={countByStatus('IN_REVIEW')} />
            </div>
          </div>
          <div className="rounded-2xl border border-brand-line bg-brand-paper p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Changes Requested</p>
            <div className="mt-1.5 text-2xl font-extrabold text-brand-coralInk">
              <StatValue loading={loading} value={countByStatus('CHANGES_REQUESTED')} />
            </div>
          </div>
          <div className="col-span-2 rounded-2xl border border-brand-line bg-brand-paper p-4 sm:col-span-1">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Approved</p>
            <div className="mt-1.5 text-2xl font-extrabold text-brand-forest">
              <StatValue loading={loading} value={countByStatus('APPROVED')} />
            </div>
          </div>
        </div>
      </div>

      {/* "Review Queue" Active Section */}
      <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-obsidian text-brand-lime">
              <CheckSquare size={18} />
            </span>
            <h2 className="text-lg font-bold text-brand-obsidian">Waiting for Review</h2>
          </div>
          <NavLink
            to="/drafts"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-lime px-3.5 py-2 text-xs font-bold text-brand-obsidian shadow-sm hover:bg-brand-limeHover"
          >
            <span>Open Review Queue</span>
          </NavLink>
        </div>

        <div className="mt-6">
          {loading ? (
            <SkeletonCards label="Loading review queue" count={2} />
          ) : error ? (
            <ErrorState title="Review queue could not be loaded" message={error} onRetry={reload} />
          ) : queue.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="Nothing is waiting for review">
              Drafts appear here when a creator submits them for review.
            </EmptyState>
          ) : (
            <DraftPreviewList drafts={queue.slice(0, 5)} />
          )}
        </div>
      </div>

      {/* Reviewer Capabilities & Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-brand-obsidian">Reviewer Capabilities</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <NavLink
            to="/drafts"
            className="group rounded-3xl border border-brand-sage bg-white p-6 shadow-sm transition hover:border-brand-obsidian hover:shadow-md"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-obsidian text-brand-lime shadow-sm">
                <ShieldCheck size={20} />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Live &amp; Ready
              </span>
            </div>
            <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2.5 py-0.5 text-[11px] font-bold text-brand-forest">
              Decision Controls
            </span>
            <h3 className="mt-2.5 font-bold text-brand-obsidian group-hover:underline decoration-brand-lime decoration-2 transition">
              Explainable AI Findings &rarr;
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Inspect AI rule violations with exact citations to brand guidelines, allowing fast
              and defensible decisions.
            </p>
          </NavLink>

          <NavLink
            to="/analytics"
            className="group rounded-3xl border border-brand-sage bg-white p-6 shadow-sm transition hover:border-brand-obsidian hover:shadow-md"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-obsidian text-brand-lime shadow-sm">
                <CheckCircle2 size={20} />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Live &amp; Ready
              </span>
            </div>
            <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2.5 py-0.5 text-[11px] font-bold text-brand-forest">
              Audit Trail
            </span>
            <h3 className="mt-2.5 font-bold text-brand-obsidian group-hover:underline decoration-brand-lime decoration-2 transition">
              Recent Activity Log &rarr;
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              See who recently created, checked, submitted and reviewed drafts, and who changed brand
              rules.
            </p>
          </NavLink>
        </div>
      </div>
    </div>
  );
}
