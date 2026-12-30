import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  TrendingUp,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Activity,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LoadingRegion, Skeleton } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/StatePanel';

export default function AnalyticsPage() {
  const { currentWorkspace } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/workspaces/analytics');
      if (res.data?.status === 'success') {
        setAnalytics(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const summary = analytics?.summary || {};
  const breakdowns = analytics?.breakdowns || {};
  const statusCounts = breakdowns?.statusCounts || {
    DRAFT: 0,
    IN_REVIEW: 0,
    CHANGES_REQUESTED: 0,
    APPROVED: 0,
  };
  const severityCounts = breakdowns?.severityCounts || { ERROR: 0, WARNING: 0, INFO: 0 };
  const topViolations = breakdowns?.topViolations || [];
  const recentActivity = analytics?.recentActivity || [];

  const totalFindings = summary.totalFindings || 0;
  const avgScore = summary.avgComplianceScore ?? 100;
  // The API reports 100% when there is nothing to measure, so say that instead.
  const resolutions = breakdowns?.resolutionCounts || {};
  const hasDecisions = (resolutions.ACCEPTED || 0) + (resolutions.DISMISSED || 0) > 0;

  const getScoreHealth = (score) => {
    if (score >= 85) return { label: 'Optimal', color: 'text-brand-forest', bg: 'bg-brand-lime' };
    if (score >= 65) return { label: 'Moderate', color: 'text-amber-800', bg: 'bg-amber-400' };
    return { label: 'At Risk', color: 'text-brand-coralInk', bg: 'bg-brand-coral' };
  };

  const health = getScoreHealth(avgScore);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-sage bg-brand-sageLight px-3 py-1 text-xs font-bold text-brand-forest">
              <TrendingUp size={13} />
              Insights &amp; Analytics
            </span>
            <span className="text-xs font-medium text-slate-600">
              Workspace: <strong className="text-brand-obsidian">{currentWorkspace?.name}</strong>
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-obsidian sm:text-3xl">
            Brand Compliance Analytics &amp; Insights
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor real-time compliance trends, rule violation patterns, and approval velocity across your team.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-brand-line bg-white px-3.5 py-2 text-xs font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-paper disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {error ? (
        <ErrorState title="Analytics could not be loaded" message={error} onRetry={fetchAnalytics} />
      ) : !analytics ? (
        <LoadingRegion label="Loading workspace analytics" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="rounded-3xl border border-brand-line bg-white p-5">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="mt-4 h-8 w-20" />
                <Skeleton className="mt-4 h-2 w-full" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-64 w-full rounded-3xl" />
            <Skeleton className="h-64 w-full rounded-3xl" />
          </div>
        </LoadingRegion>
      ) : !summary.totalDrafts ? (
        <EmptyState
          icon={TrendingUp}
          title="No drafts to measure yet"
          action={
            <NavLink
              to="/drafts"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-lime px-4 py-2 text-sm font-bold text-brand-obsidian shadow-xs hover:bg-brand-limeHover"
            >
              Go to drafts
            </NavLink>
          }
        >
          Scores, findings and approvals appear here once your team creates and checks drafts.
        </EmptyState>
      ) : (
        <>
          {/* Top 4 KPI Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Workspace Health</span>
                <span className={`text-xs font-bold ${health.color}`}>{health.label}</span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-brand-obsidian">{avgScore}%</span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-brand-sageLight">
                <div
                  className={`h-full transition-all duration-500 ${health.bg}`}
                  style={{ width: `${avgScore}%` }}
                />
              </div>
              {avgScore === 100 && totalFindings === 0 && (
                <p className="mt-2 text-[11px] text-brand-muted">
                  No findings recorded. Also shows 100% before the first check.
                </p>
              )}
            </div>

            <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Total Drafts Created</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-brand-obsidian">
                  {summary.totalDrafts || 0}
                </span>
                <span className="text-xs font-bold text-brand-forest">
                  {summary.approvedDrafts || 0} approved
                </span>
              </div>
              <p className="mt-2 text-[11px] text-brand-muted">
                {summary.pendingReview || 0} in review queue
              </p>
            </div>

            <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">AI Correction Acceptance</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-brand-obsidian">
                  {hasDecisions ? `${summary.acceptanceRate ?? 0}%` : '–'}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-brand-muted">
                {hasDecisions
                  ? 'Share of decided suggestions that people accepted'
                  : 'No suggestions accepted or dismissed yet'}
              </p>
            </div>

            <div className="rounded-3xl border border-brand-line bg-white p-5 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">Active Brand Rules</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-brand-obsidian">
                  {summary.approvedRules || 0}
                </span>
                <span className="text-xs text-brand-muted">
                  of {summary.totalRules || 0} total
                </span>
              </div>
              <p className="mt-2 text-[11px] text-brand-muted">
                Verified guidelines enforced by AI service
              </p>
            </div>
          </div>

          {/* Middle Row: Content Pipeline Funnel & Violations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Draft Pipeline Status Breakdown (6 Cols) */}
            <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-xs lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-brand-obsidian">Content Pipeline Funnel</h2>
                  <p className="text-xs text-brand-muted">Distribution of drafts across lifecycle stages</p>
                </div>
                <NavLink
                  to="/drafts"
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-obsidian hover:underline"
                >
                  <span>View Drafts</span>
                  <ArrowRight size={13} />
                </NavLink>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  {
                    label: 'Approved Content',
                    key: 'APPROVED',
                    count: statusCounts.APPROVED,
                    color: 'bg-brand-forest',
                  },
                  {
                    label: 'Under Review',
                    key: 'IN_REVIEW',
                    count: statusCounts.IN_REVIEW,
                    color: 'bg-brand-coral',
                  },
                  {
                    label: 'Changes Requested',
                    key: 'CHANGES_REQUESTED',
                    count: statusCounts.CHANGES_REQUESTED,
                    color: 'bg-rose-500',
                  },
                  {
                    label: 'Draft In Progress',
                    key: 'DRAFT',
                    count: statusCounts.DRAFT,
                    color: 'bg-slate-400',
                  },
                ].map((item) => {
                  const pct =
                    summary.totalDrafts > 0
                      ? Math.round((item.count / summary.totalDrafts) * 100)
                      : 0;
                  return (
                    <div key={item.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-brand-obsidian">{item.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-brand-obsidian">{item.count}</span>
                          <span className="text-[11px] text-brand-muted">({pct}%)</span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-brand-paper border border-brand-line">
                        <div
                          className={`h-full transition-all duration-500 ${item.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Brand Deviations & Severity (6 Cols) */}
            <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-xs lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-brand-obsidian">Top Guideline Deviations</h2>
                  <p className="text-xs text-brand-muted">Most frequent rule categories flagged by AI</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-brand-coral/40 bg-brand-coralWash px-2.5 py-0.5 text-[10px] font-bold text-brand-coralInk">
                    {severityCounts.ERROR} Critical
                  </span>
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                    {severityCounts.WARNING} Warnings
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {topViolations.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-brand-line p-8 text-center text-xs text-brand-muted">
                    <CheckCircle2 size={24} className="mx-auto text-brand-forest" />
                    <p className="mt-2 font-bold text-brand-obsidian">No rule violations recorded</p>
                    <p className="mt-0.5 text-[11px] text-brand-muted">
                      Drafts checked against brand rules will populate category insights here.
                    </p>
                  </div>
                ) : (
                  topViolations.map((v) => {
                    const pct =
                      totalFindings > 0 ? Math.round((v.count / totalFindings) * 100) : 0;
                    return (
                      <div key={v.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-brand-obsidian">{v.category}</span>
                          <span className="text-brand-muted font-semibold">
                            {v.count} finding{v.count !== 1 ? 's' : ''} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-brand-paper border border-brand-line">
                          <div
                            className="h-full bg-brand-obsidian transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Bottom Row: Audit Activity Feed */}
          <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-brand-line pb-4">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-obsidian text-brand-lime">
                  <Activity size={16} />
                </span>
                <h2 className="text-base font-extrabold text-brand-obsidian">Recent Workspace Activity Log</h2>
              </div>
              <span className="text-xs font-semibold text-brand-muted">Latest 10 events</span>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {recentActivity.length === 0 ? (
                <p className="py-6 text-center text-xs text-brand-muted">No activity recorded yet.</p>
              ) : (
                recentActivity.map((event) => (
                  <div key={event.id} className="flex items-center justify-between py-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-obsidian text-[11px] font-bold text-brand-lime">
                        {event.actor?.name?.slice(0, 2).toUpperCase() || 'SY'}
                      </span>
                      <div>
                        <p className="font-medium text-slate-700">
                          <strong className="text-brand-obsidian">{event.actor?.name || 'User'}</strong>{' '}
                          performed <span className="rounded bg-brand-paper border border-brand-line px-1.5 py-0.5 font-mono text-xs font-bold text-brand-obsidian">{event.action}</span>
                        </p>
                        <p className="text-[11px] text-brand-muted">
                          Target: {event.entityType} ({event.entityId?.slice(0, 8)}...)
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-brand-muted">
                      {new Date(event.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
