import { useState, useEffect } from 'react';
import { useParams, useNavigate, NavLink } from 'react-router-dom';
import {
  Sparkles,
  Save,
  Send,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Check,
  X,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { LoadingRegion, Skeleton } from '../components/Skeleton';
import { EmptyState } from '../components/StatePanel';

/** Swaps the flagged copy for its suggested correction, if there is one. */
const applyCorrection = (text, suggestion) =>
  suggestion?.suggestedText && suggestion?.originalText
    ? text.replace(suggestion.originalText, () => suggestion.suggestedText)
    : text;

export default function DraftEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { user, currentWorkspace } = useAuth();
  const role = currentWorkspace?.role || user?.role || 'CREATOR';

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [acting, setActing] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewDecision, setReviewDecision] = useState('APPROVED');
  const [reviewNote, setReviewNote] = useState('');

  const fetchDraft = async (draftId) => {
    try {
      setLoading(true);
      const res = await api.get(`/drafts/${draftId}`);
      if (res.data?.status === 'success') {
        const d = res.data.data.draft;
        setDraft(d);
        setTitle(d.title);
        setContent(d.content);
      }
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to load draft');
      navigate('/drafts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isNew) {
      fetchDraft(id);
    } else {
      setTitle('Untitled Marketing Draft');
      setContent('');
    }
  }, [id, isNew]);

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!content.trim()) {
      toast.error('Content cannot be empty');
      return;
    }

    try {
      setSaving(true);
      if (isNew) {
        const res = await api.post('/drafts', { title, content });
        if (res.data?.status === 'success') {
          toast.success('Draft created successfully');
          navigate(`/drafts/${res.data.data.draft.id}`);
        }
      } else {
        const res = await api.put(`/drafts/${id}`, { title, content });
        if (res.data?.status === 'success') {
          setDraft(res.data.data.draft);
          toast.success('Draft saved');
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  // The server acts on its saved copy, so send any edits before asking it to do something.
  const saveUnsavedEdits = async () => {
    if (!draft || (title === draft.title && content === draft.content)) return;
    const res = await api.put(`/drafts/${id}`, { title, content });
    setDraft((prev) => ({ ...prev, ...res.data.data.draft }));
  };

  const handleRunCheck = async () => {
    if (isNew) {
      toast.error('Please save your draft first before running brand check');
      return;
    }

    try {
      setChecking(true);
      // Auto-save content first if changed
      await api.put(`/drafts/${id}`, { title, content });

      const res = await api.post(`/drafts/${id}/check`);
      if (res.data?.status === 'success') {
        const returnedDraft = res.data.data.draft || {};
        const suggestions =
          returnedDraft.suggestions && returnedDraft.suggestions.length > 0
            ? returnedDraft.suggestions
            : res.data.data.suggestions || [];
        const score =
          returnedDraft.complianceScore !== null && returnedDraft.complianceScore !== undefined
            ? returnedDraft.complianceScore
            : res.data.data.complianceScore;

        const merged = {
          ...returnedDraft,
          complianceScore: score ?? null,
          suggestions,
        };
        setDraft(merged);
        toast.success(res.data.data.summary || 'Brand check complete!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Brand check failed');
    } finally {
      setChecking(false);
    }
  };

  const handleSuggestionAction = async (suggestionId, action) => {
    const target = suggestions.find((s) => s.id === suggestionId);
    try {
      setActing(true);
      await saveUnsavedEdits();
      const res = await api.post(`/drafts/${id}/suggestions/${suggestionId}/action`, { action });
      if (res.data?.status === 'success') {
        const updated = res.data.data.draft;
        const isComplete = updated?.suggestions?.length > 0;
        if (action === 'ACCEPT') {
          const corrected = isComplete ? updated.content : applyCorrection(content, target);
          // Keep anything typed while the request was running.
          setContent((current) =>
            current === content ? corrected : applyCorrection(current, target)
          );
        }
        if (isComplete) {
          setDraft(updated);
        } else {
          setDraft((prev) => {
            if (!prev) return prev;
            const updatedSuggestions = (prev.suggestions || []).map((s) =>
              s.id === suggestionId ? { ...s, status: action === 'ACCEPT' ? 'ACCEPTED' : 'DISMISSED' } : s
            );
            const newContent =
              action === 'ACCEPT' ? applyCorrection(prev.content, target) : prev.content;
            const pending = updatedSuggestions.filter((s) => s.status === 'PENDING');
            let penalty = 0;
            for (const s of pending) {
              penalty += s.severity === 'ERROR' ? 20 : s.severity === 'WARNING' ? 10 : 5;
            }
            return {
              ...prev,
              content: newContent,
              complianceScore: Math.max(0, Math.min(100, 100 - penalty)),
              suggestions: updatedSuggestions,
            };
          });
        }
        toast.success(action === 'ACCEPT' ? 'Suggestion accepted & applied' : 'Suggestion dismissed');
      }
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to update suggestion');
    } finally {
      setActing(false);
    }
  };

  const handleSubmitForReview = async () => {
    try {
      setActing(true);
      await saveUnsavedEdits();
      const res = await api.post(`/drafts/${id}/submit`);
      if (res.data?.status === 'success') {
        // The reply leaves out the findings, so keep the ones on screen.
        setDraft((prev) => ({ ...prev, ...res.data.data.draft }));
        toast.success('Draft submitted for team review!');
      }
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to submit draft');
    } finally {
      setActing(false);
    }
  };

  const handleReviewDecisionSubmit = async () => {
    try {
      const res = await api.post(`/drafts/${id}/review`, {
        decision: reviewDecision,
        note: reviewNote,
      });
      if (res.data?.status === 'success') {
        setDraft(res.data.data.draft);
        setReviewModalOpen(false);
        setReviewNote('');
        toast.success(
          reviewDecision === 'APPROVED' ? 'Draft approved!' : 'Changes requested on draft'
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to record review decision');
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;

  const hasBeenChecked = draft?.complianceScore !== null && draft?.complianceScore !== undefined;
  const suggestions = draft?.suggestions || [];
  const pendingSuggestions = suggestions.filter((s) => s.status === 'PENDING');
  const acceptedSuggestions = suggestions.filter((s) => s.status === 'ACCEPTED');

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <h1 className="sr-only">{isNew ? 'New draft' : 'Edit draft'}</h1>

      {/* Top Navigation Bar */}
      <div className="flex flex-col gap-4 border-b border-brand-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <NavLink
            to="/drafts"
            aria-label="Back to drafts"
            className="rounded-xl border border-brand-line p-2 text-brand-obsidian transition hover:bg-brand-sageLight"
          >
            <ArrowLeft size={18} />
          </NavLink>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-brand-sage bg-brand-sageLight px-2 py-0.5 text-xs font-bold text-brand-forest">
                {currentWorkspace?.name || 'Workspace'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs font-bold text-brand-muted">
                {isNew ? 'New Draft' : `Status: ${draft?.status || 'DRAFT'}`}
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Draft title"
              placeholder="Draft Title..."
              className="mt-0.5 w-full border-b-2 border-transparent bg-transparent text-xl font-extrabold text-brand-obsidian focus:border-brand-obsidian focus:outline-none sm:text-2xl"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving || acting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-line bg-white px-3.5 py-2 text-xs font-bold text-brand-obsidian shadow-xs hover:bg-brand-paper"
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          {!isNew && (
            <button
              onClick={handleRunCheck}
              disabled={checking || acting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-lime px-4 py-2 text-xs font-bold text-brand-obsidian shadow-xs transition hover:bg-brand-limeHover active:scale-[0.98] disabled:opacity-70"
            >
              <Sparkles size={15} className={checking ? 'animate-spin' : ''} />
              <span>{checking ? 'Analyzing Brand Rules...' : 'Run Brand Check'}</span>
            </button>
          )}

          {!isNew && (role === 'CREATOR' || role === 'ADMIN') && draft?.status !== 'APPROVED' && (
            <button
              onClick={handleSubmitForReview}
              disabled={saving || checking || acting}
              className="disabled:opacity-70 inline-flex items-center gap-1.5 rounded-xl bg-brand-obsidian px-3.5 py-2 text-xs font-bold text-brand-lime shadow-xs transition hover:bg-brand-obsidianHover"
            >
              <Send size={15} />
              <span>Submit for Review</span>
            </button>
          )}

          {!isNew && (role === 'REVIEWER' || role === 'ADMIN') && (
            <button
              onClick={() => {
                setReviewDecision('APPROVED');
                setReviewModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-sage bg-brand-sageLight px-3.5 py-2 text-xs font-bold text-brand-forest shadow-xs transition hover:bg-brand-sage"
            >
              <CheckCircle2 size={15} />
              <span>Review Decision</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingRegion
          label="Loading draft workspace"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <Skeleton className="h-96 rounded-3xl lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-52 rounded-3xl" />
          </div>
        </LoadingRegion>
      ) : (
        /* Two-Column Studio Layout */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Draft Content Editor (7 Cols) */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-xs">
              <div className="mb-3 flex items-center justify-between border-b border-brand-line pb-3 text-xs text-brand-muted">
                <span className="font-bold uppercase tracking-wider text-brand-obsidian">Draft Content Editor</span>
                <div className="flex items-center gap-3 font-semibold text-brand-muted">
                  <span>{wordCount} words</span>
                  <span>•</span>
                  <span>{charCount} characters</span>
                </div>
              </div>

              <textarea
                rows={16}
                aria-label="Draft content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste or write your marketing copy, social post, or launch announcement here..."
                className="w-full resize-y rounded-2xl border border-brand-line bg-brand-paper p-4 font-mono text-sm leading-relaxed text-brand-obsidian placeholder-slate-500 focus:border-brand-obsidian focus:bg-white focus:outline-none"
              />

              {draft?.reviewNote && (
                <div className="mt-4 rounded-2xl border border-brand-coral/30 bg-brand-coralWash p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-brand-coralInk">
                    <AlertTriangle size={14} />
                    <span>Reviewer Note:</span>
                  </div>
                  <p className="mt-1 text-xs text-brand-coralDeep leading-relaxed">{draft.reviewNote}</p>
                </div>
              )}
            </div>

            {/* Human-in-the-Loop Safeguard Notice */}
            <div className="flex items-center gap-3 rounded-2xl border border-brand-charcoal bg-brand-obsidian p-4 text-xs text-white shadow-xs">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-lime text-brand-obsidian">
                <ShieldCheck size={18} />
              </div>
              <p className="text-slate-200">
                <strong className="text-white">Polished before Published:</strong> BrandCheck AI suggests and highlights brand guideline deviations.
                You retain complete control to accept, edit, or dismiss each recommendation before publishing.
              </p>
            </div>
          </div>

          {/* Right Column: Brand Check Compliance Studio (5 Cols) */}
          <div className="space-y-4 lg:col-span-5">
            {/* Compliance Score Card */}
            <div className="rounded-3xl border border-brand-line bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-brand-obsidian">Brand Compliance Score</h2>
                  <p className="text-xs text-brand-muted">Evaluated against approved workspace guidelines</p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block text-3xl font-extrabold ${(draft?.complianceScore ?? 100) >= 85
                        ? 'text-brand-obsidian'
                        : (draft?.complianceScore ?? 100) >= 60
                          ? 'text-amber-700'
                          : 'text-brand-coralInk'
                      }`}
                  >
                    {draft?.complianceScore !== null && draft?.complianceScore !== undefined
                      ? `${draft.complianceScore}%`
                      : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-brand-sageLight">
                <div
                  className={`h-full transition-all duration-500 ${(draft?.complianceScore ?? 100) >= 85
                      ? 'bg-brand-lime'
                      : (draft?.complianceScore ?? 100) >= 60
                        ? 'bg-amber-500'
                        : 'bg-brand-coral'
                    }`}
                  style={{ width: `${draft?.complianceScore ?? 0}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-brand-line pt-3 text-xs">
                <span className="font-semibold text-brand-muted">
                  {pendingSuggestions.length} pending finding{pendingSuggestions.length !== 1 ? 's' : ''}
                </span>
                <span className="font-bold text-brand-forest">
                  {acceptedSuggestions.length} accepted
                </span>
              </div>
            </div>

            {/* Suggestions & Violations Stream */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                Guideline Findings &amp; Corrections
              </h2>

              {isNew ? (
                <div className="rounded-3xl border border-dashed border-brand-line bg-white p-8 text-center">
                  <p className="text-xs text-brand-muted">Save draft and click "Run Brand Check" to view findings.</p>
                </div>
              ) : suggestions.length === 0 && !hasBeenChecked ? (
                <EmptyState icon={Sparkles} title="Not checked yet">
                  Run a brand check to compare this draft with your approved brand rules.
                </EmptyState>
              ) : suggestions.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-brand-sage bg-brand-sageLight p-8 text-center">
                  <CheckCircle2 size={32} className="mx-auto text-brand-forest" />
                  <h3 className="mt-2 text-sm font-bold text-brand-forest">No findings</h3>
                  <p className="mt-1 text-xs text-brand-forestSoft">
                    The last check found nothing to flag. Run it again after you edit.
                  </p>
                </div>
              ) : (
                suggestions.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-2xl border p-4 shadow-xs transition ${s.status === 'ACCEPTED'
                        ? 'border-brand-sage bg-brand-sageLight'
                        : s.status === 'DISMISSED'
                          ? 'border-dashed border-slate-300 bg-slate-50'
                          : s.severity === 'ERROR'
                            ? 'border-brand-coral/30 bg-brand-coralWash'
                            : 'border-amber-200 bg-amber-50/50'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${s.severity === 'ERROR'
                              ? 'border border-brand-coral/40 bg-brand-obsidian text-brand-coral'
                              : s.severity === 'WARNING'
                                ? 'border border-amber-300 bg-amber-100 text-amber-900'
                                : 'border border-brand-sage bg-brand-sageLight text-brand-forest'
                            }`}
                        >
                          {s.severity}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700">
                          {s.category}
                        </span>
                      </div>

                      <span className="text-[10px] font-bold uppercase text-brand-muted">
                        {s.status}
                      </span>
                    </div>

                    {/* Flagged and Suggested Text */}
                    <div className="mt-2.5 space-y-1.5 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-brand-muted">FLAGGED COPY:</span>
                        <p className="mt-0.5 rounded-lg border border-brand-coral/30 bg-white px-2 py-1 font-mono text-brand-coralInk line-through">
                          "{s.originalText}"
                        </p>
                      </div>

                      {s.suggestedText && (
                        <div>
                          <span className="text-[10px] font-bold uppercase text-brand-muted">RECOMMENDED FIX:</span>
                          <p className="mt-0.5 rounded-lg border border-brand-sage bg-white px-2 py-1 font-mono text-brand-forest font-semibold">
                            "{s.suggestedText}"
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Explanation */}
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {s.explanation}
                    </p>

                    {/* Action Buttons for Pending Suggestions */}
                    {s.status === 'PENDING' && (
                      <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-200/60 pt-2.5">
                        <button
                          onClick={() => handleSuggestionAction(s.id, 'DISMISS')}
                          disabled={saving || checking || acting}
                          className="disabled:opacity-70 inline-flex items-center gap-1 rounded-lg border border-brand-line bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-brand-paper"
                        >
                          <X size={12} />
                          <span>Dismiss</span>
                        </button>

                        <button
                          onClick={() => handleSuggestionAction(s.id, 'ACCEPT')}
                          disabled={saving || checking || acting}
                          className="disabled:opacity-70 inline-flex items-center gap-1 rounded-lg bg-brand-obsidian px-3 py-1 text-[11px] font-bold text-brand-lime shadow-xs hover:bg-brand-obsidianHover"
                        >
                          <Check size={12} />
                          <span>Accept Correction</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review Decision Modal */}
      {reviewModalOpen && (
        <Modal
          title="Formal Review Decision"
          description="Record approval or request revisions with structured feedback."
          onClose={() => setReviewModalOpen(false)}
        >
          <div className="mt-4 space-y-3">
            <div>
              <p id="review-decision-label" className="text-xs font-bold text-brand-obsidian">
                Decision
              </p>
              <div
                role="group"
                aria-labelledby="review-decision-label"
                className="mt-1.5 grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={reviewDecision === 'APPROVED'}
                  onClick={() => setReviewDecision('APPROVED')}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition ${reviewDecision === 'APPROVED'
                      ? 'border-brand-forest bg-brand-sageLight text-brand-forest'
                      : 'border-brand-line text-slate-600 hover:bg-brand-paper'
                    }`}
                >
                  ✓ Approve Content
                </button>
                <button
                  type="button"
                  aria-pressed={reviewDecision === 'CHANGES_REQUESTED'}
                  onClick={() => setReviewDecision('CHANGES_REQUESTED')}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition ${reviewDecision === 'CHANGES_REQUESTED'
                      ? 'border-brand-coral bg-brand-coralWash text-brand-coralInk'
                      : 'border-brand-line text-slate-600 hover:bg-brand-paper'
                    }`}
                >
                  ⚠ Request Changes
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="review-note" className="text-xs font-bold text-brand-obsidian">
                Reviewer Note / Feedback
              </label>
              <textarea
                id="review-note"
                rows={4}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Provide guidance on required edits or approval confirmation..."
                className="mt-1.5 w-full rounded-xl border border-brand-line bg-brand-paper p-2.5 text-xs text-brand-obsidian focus:border-brand-obsidian focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="rounded-xl border border-brand-line px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-brand-paper"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleReviewDecisionSubmit}
              className="rounded-xl bg-brand-obsidian px-4 py-1.5 text-xs font-bold text-brand-lime shadow-xs hover:bg-brand-obsidianHover"
            >
              Submit Decision
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
