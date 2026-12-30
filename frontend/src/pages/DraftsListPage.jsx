import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Sparkles,
  ChevronRight,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useWorkspaceDrafts } from '../lib/useWorkspaceDrafts';
import { ConfirmDialog } from '../components/Modal';
import { SkeletonCards, StatValue } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/StatePanel';
import StatusBadge from '../components/StatusBadge';

export default function DraftsListPage() {
  const { drafts: loadedDrafts, setDrafts, loading, error, reload } = useWorkspaceDrafts();
  const drafts = loadedDrafts || [];
  const firstLoad = loading && !loadedDrafts;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [draftToDelete, setDraftToDelete] = useState(null);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/drafts/${id}`);
      toast.success('Draft deleted successfully');
      setDrafts((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete draft');
    }
  };

  const filteredDrafts = drafts.filter((d) => {
    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const matchesSearch =
      !search.trim() ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.content.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const stats = {
    total: drafts.length,
    inReview: drafts.filter((d) => d.status === 'IN_REVIEW').length,
    approved: drafts.filter((d) => d.status === 'APPROVED').length,
    avgScore:
      drafts.filter((d) => d.complianceScore !== null).length > 0
        ? Math.round(
            drafts
              .filter((d) => d.complianceScore !== null)
              .reduce((acc, curr) => acc + curr.complianceScore, 0) /
              drafts.filter((d) => d.complianceScore !== null).length
          )
        : null,
  };

  const getScoreBadge = (score) => {
    if (score === null || score === undefined) {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg border border-brand-line bg-brand-paper px-2.5 py-1 text-xs font-medium text-brand-muted">
          Not checked
        </span>
      );
    }
    let colorClass = 'border-brand-lime/60 bg-brand-obsidian text-brand-lime';
    if (score < 60) {
      colorClass = 'border-brand-coral/40 bg-brand-coralWash text-brand-coralInk';
    } else if (score < 85) {
      colorClass = 'border-amber-300 bg-amber-50 text-amber-900';
    }
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold ${colorClass}`}>
        <Sparkles size={12} />
        {score}/100
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-obsidian sm:text-3xl">
              Drafts &amp; Brand Review Studio
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Manage creator copy, execute instant AI brand compliance audits, and submit for approval.
          </p>
        </div>

        <NavLink
          to="/drafts/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 py-2.5 text-sm font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-limeHover active:scale-[0.98]"
        >
          <Plus size={18} />
          <span>New Draft</span>
        </NavLink>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Total Drafts</p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-obsidian"><StatValue loading={firstLoad} value={loadedDrafts && stats.total} /></p>
        </div>
        <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">In Review Queue</p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-coralInk"><StatValue loading={firstLoad} value={loadedDrafts && stats.inReview} /></p>
        </div>
        <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Approved Content</p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-forest"><StatValue loading={firstLoad} value={loadedDrafts && stats.approved} /></p>
        </div>
        <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">Avg Compliance Score</p>
          <p className="mt-1.5 text-2xl font-extrabold text-brand-obsidian">
            <StatValue
              loading={firstLoad}
              value={loadedDrafts && (stats.avgScore !== null ? `${stats.avgScore}%` : 'N/A')}
            />
          </p>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-line bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED'].map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === status
                  ? 'bg-brand-obsidian text-brand-lime'
                  : 'border border-brand-line bg-brand-paper text-slate-600 hover:bg-brand-sageLight hover:text-brand-obsidian'
              }`}
            >
              {status === 'ALL'
                ? 'All Drafts'
                : status === 'IN_REVIEW'
                ? 'In Review'
                : status === 'CHANGES_REQUESTED'
                ? 'Changes Requested'
                : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search drafts"
              placeholder="Search title or content..."
              className="w-full rounded-xl border border-brand-line bg-brand-paper py-1.5 pl-9 pr-3 text-xs text-brand-obsidian placeholder-slate-500 focus:border-brand-obsidian focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            title="Refresh drafts"
            aria-label="Refresh drafts"
            className="rounded-xl border border-brand-line p-2 text-brand-obsidian hover:bg-brand-sageLight"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Drafts List Table/Cards */}
      {firstLoad ? (
        <SkeletonCards label="Loading drafts" count={4} />
      ) : error ? (
        <ErrorState title="Drafts could not be loaded" message={error} onRetry={reload} />
      ) : drafts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No drafts yet"
          action={
            <NavLink
              to="/drafts/new"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-lime px-4 py-2 text-sm font-bold text-brand-obsidian shadow-xs hover:bg-brand-limeHover"
            >
              <Plus size={16} />
              Create your first draft
            </NavLink>
          }
        >
          Write or paste marketing copy, then check it against your approved brand rules.
        </EmptyState>
      ) : filteredDrafts.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No drafts match"
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl border border-brand-line bg-white px-4 py-2 text-sm font-bold text-brand-obsidian hover:bg-brand-sageLight"
            >
              Clear search and filters
            </button>
          }
        >
          Try another search or status.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {filteredDrafts.map((draft) => (
            <div
              key={draft.id}
              className="group relative flex flex-col justify-between gap-4 rounded-3xl border border-brand-line bg-white p-5 shadow-xs transition hover:border-brand-obsidian hover:shadow-md sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-extrabold text-brand-obsidian group-hover:text-brand-obsidian">
                    {/* Stretched link: the whole card opens the draft, by mouse or keyboard. */}
                    <Link to={`/drafts/${draft.id}`} className="after:absolute after:inset-0 after:rounded-3xl">
                      {draft.title}
                    </Link>
                  </h2>
                  <StatusBadge status={draft.status} />
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {draft.content}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-brand-muted">
                  <span>Author: <strong className="text-slate-700">{draft.creator?.name || 'You'}</strong></span>
                  <span>Updated: {new Date(draft.updatedAt).toLocaleDateString()}</span>
                  {draft.reviewer && (
                    <span>Reviewer: <strong className="text-slate-700">{draft.reviewer.name}</strong></span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center">
                {getScoreBadge(draft.complianceScore)}

                <button
                  type="button"
                  onClick={() => setDraftToDelete(draft)}
                  title="Delete draft"
                  aria-label={`Delete ${draft.title}`}
                  className="relative z-10 rounded-lg p-2 text-brand-muted transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={16} />
                </button>

                <div className="flex items-center gap-1 rounded-xl bg-brand-obsidian px-3 py-2 text-xs font-bold text-brand-lime shadow-xs transition group-hover:bg-brand-obsidianHover">
                  <span>Open Studio</span>
                  <ChevronRight size={14} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {draftToDelete && (
        <ConfirmDialog
          title="Delete this draft?"
          description={`“${draftToDelete.title}” and its findings will be removed.`}
          confirmLabel="Delete draft"
          onConfirm={() => handleDelete(draftToDelete.id)}
          onClose={() => setDraftToDelete(null)}
        />
      )}
    </div>
  );
}
